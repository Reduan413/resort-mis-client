// ---------------------------------------------------------------------------
// Booking controller (admin): list, view, add and change bookings.
// ---------------------------------------------------------------------------

import { connectDB, saveDB } from "../config/db.js";
import {
  BOOKING_STATUSES,
  OPEN_STATUSES,
  PAY_METHODS,
  ROOM_HOLDING_STATUSES,
  createBooking,
  getBusyRooms,
  getPaymentStatus,
  toBooking,
} from "../services/bookingService.js";
import { loadContent } from "../services/contentService.js";
import { ApiError } from "../utils/ApiError.js";
import { today } from "../utils/dates.js";
import { isoDate, str } from "../utils/validate.js";

/** Find a booking by its code (e.g. "NCR-7KQ2M"), or answer 404. */
const findBookingOr404 = (data, code) => {
  const wanted = String(code).toUpperCase();
  const booking = data.bookings.find((b) => b.id === wanted);
  if (!booking) throw new ApiError(404, "Booking not found.");
  return booking;
};

// GET /api/admin/bookings?view=upcoming|in-house|past|all&status=&q=&from=&to=&limit=
// All filters are optional.
export const listBookings = async (query) => {
  const data = await connectDB();
  const todayDate = today();
  let list = data.bookings; // made smaller step by step

  // 1. View
  const view = query.view ?? "all";
  const statusIsGiven = query.status && BOOKING_STATUSES.includes(query.status);

  if (view === "upcoming") {
    list = list.filter((b) => b.checkOut >= todayDate);
    if (!statusIsGiven) list = list.filter((b) => OPEN_STATUSES.includes(b.status));
  }
  if (view === "in-house" && !statusIsGiven) {
    list = list.filter((b) => b.status === "Checked-in");
  }
  if (view === "past") {
    list = list.filter((b) => b.checkOut < todayDate || b.status === "Checked-out");
  }

  // 2. Status (only if it's a real status). It replaces the status rule of the view.
  if (statusIsGiven) {
    list = list.filter((b) => b.status === query.status);
  }

  // 3. Search text (in code, name, phone, email, room number), ignoring upper/lower case
  const search = str(query.q, 60).toLowerCase();
  if (search) {
    list = list.filter((b) => {
      const texts = [b.id, b.guest.name, b.guest.phone, b.guest.email, b.roomNumber];
      return texts.some((text) => String(text ?? "").toLowerCase().includes(search));
    });
  }

  // 4. Date range: stays that overlap from → to
  if (query.from) {
    const from = isoDate(query.from, "from");
    list = list.filter((b) => b.checkOut > from);
  }
  if (query.to) {
    const to = isoDate(query.to, "to");
    list = list.filter((b) => b.checkIn < to);
  }

  // 5. Sort (past: newest first, others: soonest first) and limit
  let limit = Math.floor(Number(query.limit)) || 200;
  if (limit < 1) limit = 1;
  if (limit > 500) limit = 500;

  const direction = view === "past" ? -1 : 1;
  // [...list] = a copy, because sort() changes the list it is called on
  const sorted = [...list].sort((a, b) => a.checkIn.localeCompare(b.checkIn) * direction);

  return sorted.slice(0, limit).map(toBooking);
};

// GET /api/admin/bookings/:code      e.g. /api/admin/bookings/NCR-7KQ2M
export const getBooking = async (code) => {
  const data = await connectDB();
  return toBooking(findBookingOr404(data, code));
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
  const content = await loadContent();
  const data = await connectDB();
  const booking = findBookingOr404(data, code);

  // Work on a COPY. Only when every step below is fine do we put it back.
  // (If a step throws an error halfway, the saved booking is still untouched.)
  const next = structuredClone(booking);

  // ---- 1. Status (e.g. Confirmed → Checked-in, or Cancelled) ----
  if (changes.status && changes.status !== next.status) {
    if (!BOOKING_STATUSES.includes(changes.status)) throw new ApiError(400, "Unknown status.");

    const heldRoomBefore = ROOM_HOLDING_STATUSES.includes(next.status);
    const holdsRoomAfter = ROOM_HOLDING_STATUSES.includes(changes.status);

    // e.g. Cancelled → Confirmed: take the room back, but only if it's still free.
    // (The other way round, e.g. Confirmed → Cancelled, frees the room automatically:
    //  a cancelled booking holds no room.)
    if (!heldRoomBefore && holdsRoomAfter) {
      const busyRooms = getBusyRooms(data, next.checkIn, next.checkOut, next.id);
      if (busyRooms.has(next.roomNumber)) {
        throw new ApiError(409, `Room ${next.roomNumber} has been re-booked for those dates. Move the booking to another room first.`);
      }
    }

    next.status = changes.status;
  }

  // ---- 2. Move to another room of the same type ----
  if (changes.roomNumber && changes.roomNumber !== next.roomNumber) {
    const newRoom = changes.roomNumber;

    const roomType = content.rooms.find((t) => t.id === next.roomTypeId);
    if (!roomType || !roomType.roomNumbers.includes(newRoom)) {
      throw new ApiError(400, `Room ${newRoom} is not a ${roomType?.name ?? "room of this type"}.`);
    }

    // If the booking holds a room, the new room must be free for those dates
    if (ROOM_HOLDING_STATUSES.includes(next.status)) {
      const busyRooms = getBusyRooms(data, next.checkIn, next.checkOut, next.id);
      if (busyRooms.has(newRoom)) throw new ApiError(409, `Room ${newRoom} is occupied for those dates.`);
    }

    next.roomNumber = newRoom;
  }

  // ---- 3. Record a payment ----
  if (changes.payment) {
    const amount = Math.round(Number(changes.payment.amount));
    if (!(amount > 0)) throw new ApiError(400, "Payment amount must be above 0.");
    if (!PAY_METHODS.includes(changes.payment.method)) throw new ApiError(400, "Unknown payment method.");

    // Never record more than what is still owed
    const stillOwed = next.total - next.paid;
    const applied = Math.min(amount, stillOwed);
    if (applied <= 0) throw new ApiError(400, "This booking is already fully paid.");

    next.payments.push({ amount: applied, method: changes.payment.method, note: "Recorded by staff", at: new Date().toISOString() });
    next.paid += applied;
    next.paymentStatus = getPaymentStatus(next.paid, next.total);
  }

  // ---- 4. Staff notes ----
  if (changes.notes !== undefined) {
    next.notes = str(changes.notes, 2000);
  }

  // ---- 5. Save everything ----
  Object.assign(booking, next); // copy the changed fields into the saved booking
  await saveDB();
  return toBooking(booking);
};
