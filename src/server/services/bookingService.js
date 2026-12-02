// ---------------------------------------------------------------------------
// Shared booking helpers, used by several controllers:
//
//   toBooking()        saved booking → the shape the website expects
//   getPaymentStatus() "Unpaid" / "Partial" / "Paid"
//   getBusyRooms()     the double-booking guard
//   createBooking()    used by the website (guests) AND the admin panel (staff)
// ---------------------------------------------------------------------------

import { randomInt } from "node:crypto";
import { connectDB, saveDB } from "../config/db.js";
import { ApiError } from "../utils/ApiError.js";
import { today } from "../utils/dates.js";
import { quote, validateStay } from "../utils/pricing.js";
import { int, isoDate, str } from "../utils/validate.js";
import { loadContent } from "./contentService.js";

export const PAY_METHODS = ["resort", "bkash", "nagad", "card", "cash"];
export const BOOKING_STATUSES = ["Pending", "Confirmed", "Checked-in", "Checked-out", "Cancelled", "No-show"];

// Statuses where the booking holds its room (the room is NOT free for others)
export const ROOM_HOLDING_STATUSES = ["Pending", "Confirmed", "Checked-in", "Checked-out"];

// Statuses of a stay that is still coming or happening now
export const OPEN_STATUSES = ["Pending", "Confirmed", "Checked-in"];

// Bangladeshi mobile number, e.g. 01712345678 or +8801712345678
const PHONE_FORMAT = /^(\+?88)?01[3-9]\d{8}$/;
const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ===========================================================================
// Formatting
// ===========================================================================

/** Saved booking → what we send to the browser (everything except the list of payments). */
export const toBooking = (booking) => {
  return {
    id: booking.id, // the booking code, e.g. "NCR-7KQ2M"
    roomTypeId: booking.roomTypeId,
    roomNumber: booking.roomNumber,
    checkIn: booking.checkIn,
    checkOut: booking.checkOut,
    guests: booking.guests,
    guest: {
      name: booking.guest.name,
      phone: booking.guest.phone,
      email: booking.guest.email ?? "",
      requests: booking.guest.requests ?? "",
    },
    total: booking.total,
    paid: booking.paid,
    payMethod: booking.payMethod,
    status: booking.status,
    paymentStatus: booking.paymentStatus,
    source: booking.source,
    createdAt: booking.createdAt,
    notes: booking.notes ?? "",
  };
};

/** "Unpaid", "Partial" or "Paid" */
export const getPaymentStatus = (paid, total) => {
  if (paid <= 0) return "Unpaid";
  if (paid >= total) return "Paid";
  return "Partial";
};

// ===========================================================================
// The double-booking guard
// ===========================================================================

/**
 * Room numbers that are taken on at least one night between checkIn and checkOut.
 *
 * Two stays overlap when each one starts before the other one ends:
 *   Dec 1 → Dec 3  and  Dec 2 → Dec 5   overlap (the night of Dec 2)
 *   Dec 1 → Dec 3  and  Dec 3 → Dec 5   do NOT overlap (one leaves, the other arrives)
 *
 * `exceptBookingId` (optional): ignore this booking, used when a booking is checked against itself.
 */
export const getBusyRooms = (data, checkIn, checkOut, exceptBookingId) => {
  const busy = new Set();

  for (const booking of data.bookings) {
    if (booking.id === exceptBookingId) continue;
    if (!ROOM_HOLDING_STATUSES.includes(booking.status)) continue; // cancelled bookings hold no room

    const overlaps = booking.checkIn < checkOut && booking.checkOut > checkIn;
    if (overlaps) busy.add(booking.roomNumber);
  }

  return busy;
};

// ===========================================================================
// Create a booking
// ===========================================================================

/** A random booking code like "NCR-7KQ2M" (no 0/O or 1/I, so it's easy to read). */
const makeBookingCode = () => {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "NCR-";
  for (let i = 0; i < 5; i++) {
    code += letters[randomInt(letters.length)];
  }
  return code;
};

/**
 * Create a booking.
 *   isStaff = false → a guest on the website
 *   isStaff = true  → staff in the admin panel (phone / walk-in)
 *
 * input: { roomTypeId, roomNumber?, checkIn, checkOut, guests, guest: { name, phone, email, requests }, payMethod, paid? }
 *
 * The price is ALWAYS calculated here on the server. We never trust a price sent by the browser.
 */
export const createBooking = async (input, isStaff) => {
  const content = await loadContent();

  // ---- 1. Room type ----
  const roomType = content.rooms.find((t) => t.id === input.roomTypeId);
  if (!roomType) throw new ApiError(400, "Unknown room type.");

  // ---- 2. Dates ----
  const checkIn = isoDate(input.checkIn, "checkIn");
  const checkOut = isoDate(input.checkOut, "checkOut");

  // Guests can only book from today. Staff may also enter a stay that already started.
  let earliestCheckIn = today();
  if (isStaff && checkIn < earliestCheckIn) earliestCheckIn = checkIn;

  const dateError = validateStay(checkIn, checkOut, earliestCheckIn, content.pricing);
  if (dateError) throw new ApiError(400, dateError);

  // ---- 3. Number of guests ----
  const guests = int(input.guests, 1, 20);
  if (guests > roomType.capacity) {
    throw new ApiError(400, `${roomType.name} sleeps up to ${roomType.capacity}.`);
  }

  // ---- 4. Guest details ----
  const name = str(input.guest?.name, 100);
  const phone = str(input.guest?.phone, 20).replace(/[\s-]/g, ""); // remove spaces and dashes
  const email = str(input.guest?.email, 120);
  const requests = str(input.guest?.requests, 1000);

  if (name.length < 2) throw new ApiError(400, "Guest name is required.");
  if (!PHONE_FORMAT.test(phone)) throw new ApiError(400, "Enter a valid Bangladeshi mobile number (01XXXXXXXXX).");
  if (!isStaff && !EMAIL_FORMAT.test(email)) throw new ApiError(400, "Enter a valid email address."); // required for guests
  if (email && !EMAIL_FORMAT.test(email)) throw new ApiError(400, "Email address looks wrong."); // optional for staff

  // ---- 5. Payment method ("cash" is only for staff at the desk) ----
  const payMethod = input.payMethod;
  if (!PAY_METHODS.includes(payMethod)) throw new ApiError(400, "Choose a payment option.");
  if (!isStaff && payMethod === "cash") throw new ApiError(400, "Choose a payment option.");

  // ---- 6. Price and amount paid ----
  const price = quote(roomType, checkIn, checkOut, content.pricing); // { nights, total, deposit }

  let paid;
  if (isStaff) {
    // Whatever staff actually received (between 0 and the total)
    const received = Math.round(Number(input.paid) || 0);
    paid = Math.max(0, Math.min(price.total, received));
  } else if (payMethod === "resort") {
    paid = 0; // guest pays at the resort
  } else {
    paid = price.deposit; // online advance (simulated in this demo)
  }

  // ---- 7. Find a free room ----
  // From here until the booking is added to the list there is NO `await`.
  // So no other request can take the room in between (see config/db.js).
  const data = await connectDB();

  // Rooms to try, in order. If staff picked a room, try that one first.
  let roomsToTry = roomType.roomNumbers;
  if (input.roomNumber && roomType.roomNumbers.includes(input.roomNumber)) {
    const others = roomType.roomNumbers.filter((n) => n !== input.roomNumber);
    roomsToTry = [input.roomNumber, ...others];
  }

  const busyRooms = getBusyRooms(data, checkIn, checkOut);
  const roomNumber = roomsToTry.find((candidate) => !busyRooms.has(candidate));

  if (!roomNumber) {
    throw new ApiError(409, `Sorry — no ${roomType.name} is free for those dates any more. Please choose another room or dates.`);
  }

  // ---- 8. Add the booking ----
  const payments = [];
  if (paid > 0) {
    payments.push({ amount: paid, method: payMethod, note: isStaff ? "Taken at desk" : "Online advance (demo)", at: new Date().toISOString() });
  }

  // Demo: online payment is simulated, so it confirms instantly.
  // With a real payment gateway, set "Confirmed" when the gateway says the payment succeeded.
  const status = isStaff || payMethod !== "resort" ? "Confirmed" : "Pending";

  // A random code that no other booking has yet
  let code = makeBookingCode();
  while (data.bookings.some((b) => b.id === code)) {
    code = makeBookingCode();
  }

  const booking = {
    id: code,
    roomTypeId: roomType.id,
    roomNumber,
    checkIn,
    checkOut,
    guests,
    guest: { name, phone, email, requests },
    total: price.total,
    paid,
    payMethod,
    payments,
    status,
    paymentStatus: getPaymentStatus(paid, price.total),
    source: isStaff ? "walk-in" : "website",
    notes: "",
    createdAt: new Date().toISOString(),
  };

  data.bookings.push(booking);
  await saveDB();

  return toBooking(booking);
};
