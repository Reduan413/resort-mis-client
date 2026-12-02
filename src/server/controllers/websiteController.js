// ---------------------------------------------------------------------------
// Website controller: what the public website needs (no login).
//
// A controller function is a normal function:
//   it GETS plain values  → query (URL ?params), body (JSON sent), an id from the URL
//   it RETURNS the answer → the route file sends it with Response.json(...)
//
// The route files live in src/app/api/. Example: src/app/api/content/route.js
// calls getContent() below.
//
// If something is wrong we `throw new ApiError(status, "message")`.
// The route file catches it and errorResponse() (utils/errorResponse.js) sends
// it back as { error: "message" }.
// ---------------------------------------------------------------------------

import { connectDB } from "../config/db.js";
import { createBooking, getBusyRooms, toBooking } from "../services/bookingService.js";
import { loadContent } from "../services/contentService.js";
import { ApiError } from "../utils/ApiError.js";
import { nightsBetween } from "../utils/dates.js";
import { isoDate, str } from "../utils/validate.js";

// GET /api/content
// Everything the website shows: rooms, rates, texts, experiences, FAQs.
export const getContent = async () => {
  const content = await loadContent();
  return content;
};

// GET /api/availability?checkIn=2026-12-01&checkOut=2026-12-03
// How many rooms of each type are free → { "deluxe": 3, "suite": 1, ... }
export const getAvailability = async (query) => {
  // 1. Read and check the dates
  const checkIn = isoDate(query.checkIn, "checkIn");
  const checkOut = isoDate(query.checkOut, "checkOut");
  if (checkOut <= checkIn) throw new ApiError(400, "checkOut must be after checkIn.");
  if (nightsBetween(checkIn, checkOut) > 31) throw new ApiError(400, "Range too long.");

  // 2. Which rooms are already booked on any of those nights?
  const content = await loadContent();
  const data = await connectDB();
  const busyRooms = getBusyRooms(data, checkIn, checkOut);

  // 3. Count the free rooms of each type
  const result = {};
  for (const roomType of content.rooms) {
    const freeRooms = roomType.roomNumbers.filter((n) => !busyRooms.has(n));
    result[roomType.id] = freeRooms.length;
  }

  return result;
};

// POST /api/bookings
// A guest books a room from the website.
// body: { roomTypeId, checkIn, checkOut, guests, guest: { name, phone, email, requests }, payMethod }
export const createGuestBooking = async (body) => {
  // Only take the fields a guest is allowed to send.
  // (A guest must NOT be able to pick a room number or say how much they paid.)
  const input = {
    roomTypeId: body.roomTypeId,
    checkIn: body.checkIn,
    checkOut: body.checkOut,
    guests: body.guests,
    guest: body.guest,
    payMethod: body.payMethod,
  };

  const booking = await createBooking(input, false);
  return booking;
};

// POST /api/bookings/lookup
// A guest checks their booking. body: { id, phone }
// We use POST (not GET) so the phone number is not in the URL or server logs.
export const lookupBooking = async (body) => {
  const code = str(body.id, 20).toUpperCase();
  const phone = str(body.phone, 20);

  // Compare only the last 10 digits, so "+8801712345678" matches "01712345678"
  const last10Digits = (text) => text.replace(/\D/g, "").slice(-10);

  const data = await connectDB();
  const doc = data.bookings.find((b) => b.id === code);

  if (!doc || last10Digits(doc.guest.phone) !== last10Digits(phone)) {
    // Same message in both cases, so nobody can guess which booking codes exist
    throw new ApiError(404, "No booking found with that ID and mobile number.");
  }

  // Send only the safe fields (no email, phone, notes, ...)
  const booking = toBooking(doc);
  return {
    id: booking.id,
    roomTypeId: booking.roomTypeId,
    roomNumber: booking.roomNumber,
    checkIn: booking.checkIn,
    checkOut: booking.checkOut,
    guests: booking.guests,
    total: booking.total,
    paid: booking.paid,
    status: booking.status,
    paymentStatus: booking.paymentStatus,
    guestName: booking.guest.name,
  };
};
