// ---------------------------------------------------------------------------
// Booking controller (admin): list, view, add and change bookings.
// ---------------------------------------------------------------------------

import { Booking, BOOKING_STATUSES, PAY_METHODS } from "../models/Booking.js";
import {
  OPEN_STATUSES,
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

/** Make text safe to use inside a RegExp (so "a.b" searches for a dot, not "any character"). */
const escapeRegex = (text) => {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

/** Find a booking by its code (e.g. "NCR-7KQ2M"), or answer 404. */
const findBookingOr404 = async (code) => {
  const doc = await Booking.findOne({ code: String(code).toUpperCase() });
  if (!doc) throw new ApiError(404, "Booking not found.");
  return doc;
};

// GET /api/admin/bookings?view=upcoming|in-house|past|all&status=&q=&from=&to=&limit=
// All filters are optional.
export const listBookings = async (query) => {
  const filter = {}; // the MongoDB query, built step by step

  // 1. View
  const view = query.view ?? "all";
  if (view === "upcoming") {
    filter.checkOut = { $gte: today() };
    filter.status = { $in: OPEN_STATUSES };
  }
  if (view === "in-house") {
    filter.status = "Checked-in";
  }
  if (view === "past") {
    filter.$or = [{ checkOut: { $lt: today() } }, { status: "Checked-out" }];
  }

  // 2. Status (only if it's a real status)
  if (query.status && BOOKING_STATUSES.includes(query.status)) {
    filter.status = query.status;
  }

  // 3. Search text (in code, name, phone, email, room number)
  const search = str(query.q, 60);
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i"); // "i" = ignore upper/lower case
    filter.$and = [
      {
        $or: [{ code: pattern }, { "guest.name": pattern }, { "guest.phone": pattern }, { "guest.email": pattern }, { roomNumber: pattern }],
      },
    ];
  }

  // 4. Date range: stays that overlap from → to
  if (query.from) {
    filter.checkOut = { ...filter.checkOut, $gt: isoDate(query.from, "from") };
  }
  if (query.to) {
    filter.checkIn = { $lt: isoDate(query.to, "to") };
  }

  // 5. Limit and sort (past: newest first, others: soonest first)
  let limit = Number(query.limit) || 200;
  if (limit < 1) limit = 1;
  if (limit > 500) limit = 500;

  const sortDirection = view === "past" ? -1 : 1;

  const docs = await Booking.find(filter).sort({ checkIn: sortDirection }).limit(limit).lean();
  return docs.map(toBooking);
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
      await releaseNights(doc._id);
    }

    if (!heldRoomBefore && holdsRoomAfter) {
      // e.g. Cancelled → Confirmed: take the room back (if it's still free)
      const gotIt = await claimNights(doc._id, doc.roomNumber, doc.checkIn, doc.checkOut);
      if (!gotIt) {
        throw new ApiError(409, `Room ${doc.roomNumber} has been re-booked for those dates. Move the booking to another room first.`);
      }
    }

    doc.status = changes.status;
  }

  // ---- 2. Move to another room of the same type ----
  if (changes.roomNumber && changes.roomNumber !== doc.roomNumber) {
    const newRoom = changes.roomNumber;

    const content = await loadContent();
    const roomType = content.rooms.find((t) => t.id === doc.roomTypeSlug);
    if (!roomType || !roomType.roomNumbers.includes(newRoom)) {
      throw new ApiError(400, `Room ${newRoom} is not a ${roomType?.name ?? "room of this type"}.`);
    }

    // If the booking holds a room: reserve the new room first, then free the old one
    if (ROOM_HOLDING_STATUSES.includes(doc.status)) {
      const gotIt = await claimNights(doc._id, newRoom, doc.checkIn, doc.checkOut);
      if (!gotIt) throw new ApiError(409, `Room ${newRoom} is occupied for those dates.`);

      await releaseNights(doc._id, doc.roomNumber);
    }

    doc.roomNumber = newRoom;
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

    doc.payments.push({ amount: applied, method: changes.payment.method, note: "Recorded by staff", at: new Date() });
    doc.paid += applied;
    doc.paymentStatus = getPaymentStatus(doc.paid, doc.total);
  }

  // ---- 4. Staff notes ----
  if (changes.notes !== undefined) {
    doc.notes = str(changes.notes, 2000);
  }

  // ---- 5. Save everything ----
  await doc.save();
  return toBooking(doc);
};
