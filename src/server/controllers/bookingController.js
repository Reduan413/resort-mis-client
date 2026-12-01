// ---------------------------------------------------------------------------
// Booking controller (admin): list, view, add and change bookings.
// ---------------------------------------------------------------------------

import { query, queryOne } from "../config/db.js";
import {
  BOOKING_STATUSES,
  OPEN_STATUSES,
  PAY_METHODS,
  ROOM_HOLDING_STATUSES,
  claimNights,
  createBooking,
  getPaymentStatus,
  releaseNights,
  toBooking,
} from "../services/bookingService.js";
import { loadContent } from "../services/contentService.js";
import { ApiError } from "../utils/ApiError.js";
import { today } from "../utils/dates.js";
import { isoDate, str } from "../utils/validate.js";

/** Make text safe to use inside LIKE (so "50%" searches for a real "%", not "anything"). */
const escapeLike = (text) => {
  return text.replace(/[\\%_]/g, "\\$&");
};

/** Find a booking by its code (e.g. "NCR-7KQ2M"), or answer 404. */
const findBookingOr404 = async (code) => {
  const doc = await queryOne(`SELECT * FROM bookings WHERE code = $1`, [String(code).toUpperCase()]);
  if (!doc) throw new ApiError(404, "Booking not found.");
  return doc;
};

// GET /api/admin/bookings?view=upcoming|in-house|past|all&status=&q=&from=&to=&limit=
// All filters are optional.
export const listBookings = async (filters) => {
  // The SQL "WHERE" is built step by step:
  //   conditions = ["check_out >= $1", "status = $2"]   params = ["2026-12-01", "Confirmed"]
  const conditions = [];
  const params = [];
  /** Remember a value and get its placeholder ("$1", "$2", ...) back. */
  const param = (value) => {
    params.push(value);
    return `$${params.length}`;
  };

  // 1. View
  const view = filters.view ?? "all";
  let statusCondition = null; // kept apart, because step 2 may replace it
  if (view === "upcoming") {
    conditions.push(`check_out >= ${param(today())}`);
    statusCondition = `status IN (SELECT value FROM json_each(${param(OPEN_STATUSES)}))`; // status is one of the list
  }
  if (view === "in-house") {
    statusCondition = `status = 'Checked-in'`;
  }
  if (view === "past") {
    conditions.push(`(check_out < ${param(today())} OR status = 'Checked-out')`);
  }

  // 2. Status (only if it's a real status)
  if (filters.status && BOOKING_STATUSES.includes(filters.status)) {
    statusCondition = `status = ${param(filters.status)}`;
  }
  if (statusCondition) conditions.push(statusCondition);

  // 3. Search text (in code, name, phone, email, room number). LIKE ignores upper/lower case
  const search = str(filters.q, 60);
  if (search) {
    const p = param(`%${escapeLike(search)}%`);
    const like = `LIKE ${p} ESCAPE '\\'`;
    conditions.push(`(code ${like} OR guest_name ${like} OR guest_phone ${like} OR guest_email ${like} OR room_number ${like})`);
  }

  // 4. Date range: stays that overlap from → to
  if (filters.from) {
    conditions.push(`check_out > ${param(isoDate(filters.from, "from"))}`);
  }
  if (filters.to) {
    conditions.push(`check_in < ${param(isoDate(filters.to, "to"))}`);
  }

  // 5. Limit and sort (past: newest first, others: soonest first)
  let limit = Math.floor(Number(filters.limit)) || 200;
  if (limit < 1) limit = 1;
  if (limit > 500) limit = 500;

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const direction = view === "past" ? "DESC" : "ASC";

  const rows = await query(`SELECT * FROM bookings ${where} ORDER BY check_in ${direction} LIMIT ${param(limit)}`, params);
  return rows.map(toBooking);
};

// GET /api/admin/bookings/:code      e.g. /api/admin/bookings/NCR-7KQ2M
export const getBooking = async (code) => {
  const doc = await findBookingOr404(code);
  return toBooking(doc);
};

// POST /api/admin/bookings
// Staff add a phone / walk-in booking (they may choose the room and record what was paid).
export const createStaffBooking = async (body) => {
  const booking = await createBooking(body, true);
  return booking;
};

// PATCH /api/admin/bookings/:code
// body (every field optional): { status?, roomNumber?, payment?: { amount, method }, notes? }
export const updateBooking = async (code, changes) => {
  const doc = await findBookingOr404(code);

  // ---- 1. Status (e.g. Confirmed → Checked-in, or Cancelled) ----
  if (changes.status && changes.status !== doc.status) {
    if (!BOOKING_STATUSES.includes(changes.status)) throw new ApiError(400, "Unknown status.");

    const heldRoomBefore = ROOM_HOLDING_STATUSES.includes(doc.status);
    const holdsRoomAfter = ROOM_HOLDING_STATUSES.includes(changes.status);

    if (heldRoomBefore && !holdsRoomAfter) {
      // e.g. Confirmed → Cancelled: free the room for other guests
      await releaseNights(doc.id);
    }

    if (!heldRoomBefore && holdsRoomAfter) {
      // e.g. Cancelled → Confirmed: take the room back (if it's still free)
      const gotIt = await claimNights(doc.id, doc.room_number, doc.check_in, doc.check_out);
      if (!gotIt) {
        throw new ApiError(409, `Room ${doc.room_number} has been re-booked for those dates. Move the booking to another room first.`);
      }
    }

    doc.status = changes.status;
  }

  // ---- 2. Move to another room of the same type ----
  if (changes.roomNumber && changes.roomNumber !== doc.room_number) {
    const newRoom = changes.roomNumber;

    const content = await loadContent();
    const roomType = content.rooms.find((t) => t.id === doc.room_type_slug);
    if (!roomType || !roomType.roomNumbers.includes(newRoom)) {
      throw new ApiError(400, `Room ${newRoom} is not a ${roomType?.name ?? "room of this type"}.`);
    }

    // If the booking holds a room: reserve the new room first, then free the old one
    if (ROOM_HOLDING_STATUSES.includes(doc.status)) {
      const gotIt = await claimNights(doc.id, newRoom, doc.check_in, doc.check_out);
      if (!gotIt) throw new ApiError(409, `Room ${newRoom} is occupied for those dates.`);

      await releaseNights(doc.id, doc.room_number);
    }

    doc.room_number = newRoom;
  }

  // ---- 3. Record a payment ----
  if (changes.payment) {
    const amount = Math.round(Number(changes.payment.amount));
    if (!(amount > 0)) throw new ApiError(400, "Payment amount must be above 0.");
    if (!PAY_METHODS.includes(changes.payment.method)) throw new ApiError(400, "Unknown payment method.");

    // Never record more than what is still owed
    const stillOwed = doc.total - doc.paid;
    const applied = Math.min(amount, stillOwed);
    if (applied <= 0) throw new ApiError(400, "This booking is already fully paid.");

    doc.payments.push({ amount: applied, method: changes.payment.method, note: "Recorded by staff", at: new Date().toISOString() });
    doc.paid += applied;
    doc.payment_status = getPaymentStatus(doc.paid, doc.total);
  }

  // ---- 4. Staff notes ----
  if (changes.notes !== undefined) {
    doc.notes = str(changes.notes, 2000);
  }

  // ---- 5. Save everything ----
  const saved = await queryOne(
    `UPDATE bookings
     SET status = $2, room_number = $3, payments = $4, paid = $5, payment_status = $6, notes = $7
     WHERE id = $1
     RETURNING *`,
    [doc.id, doc.status, doc.room_number, doc.payments, doc.paid, doc.payment_status, doc.notes],
  );
  return toBooking(saved);
};
