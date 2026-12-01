// ---------------------------------------------------------------------------
// Shared booking helpers, used by several controllers:
//
//   toBooking()        database booking → the shape the website expects
//   getPaymentStatus() "Unpaid" / "Partial" / "Paid"
//   claimNights(), releaseNights(), getBusyRooms()   the double-booking guard
//   createBooking()    used by the website (guests) AND the admin panel (staff)
// ---------------------------------------------------------------------------

import { randomInt } from "node:crypto";
import mongoose from "mongoose";
import { Booking, PAY_METHODS } from "../models/Booking.js";
import { RoomNight } from "../models/RoomNight.js";
import { ApiError } from "../utils/ApiError.js";
import { listNights, today } from "../utils/dates.js";
import { quote, validateStay } from "../utils/pricing.js";
import { int, isoDate, str } from "../utils/validate.js";
import { loadContent } from "./contentService.js";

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

/** Database booking → { id, roomTypeId, checkIn, guest, total, status, ... } */
export const toBooking = (doc) => {
  return {
    id: doc.code, // the website calls the booking code "id"
    roomTypeId: doc.roomTypeSlug,
    roomNumber: doc.roomNumber,
    checkIn: doc.checkIn,
    checkOut: doc.checkOut,
    guests: doc.guests,
    guest: {
      name: doc.guest.name,
      phone: doc.guest.phone,
      email: doc.guest.email ?? "",
      requests: doc.guest.requests ?? "",
    },
    total: doc.total,
    paid: doc.paid,
    payMethod: doc.payMethod,
    status: doc.status,
    paymentStatus: doc.paymentStatus,
    source: doc.source,
    createdAt: new Date(doc.createdAt).toISOString(),
    notes: doc.notes ?? "",
  };
};

/** "Unpaid", "Partial" or "Paid" */
export const getPaymentStatus = (paid, total) => {
  if (paid <= 0) return "Unpaid";
  if (paid >= total) return "Paid";
  return "Partial";
};

// ===========================================================================
// Room nights: the double-booking guard (see models/RoomNight.js)
// ===========================================================================

/**
 * Try to reserve every night of a stay in one room.
 * Returns true if we got ALL nights, false if any night was already taken.
 */
export const claimNights = async (bookingId, roomNumber, checkIn, checkOut) => {
  const rows = listNights(checkIn, checkOut).map((date) => ({ roomNumber, date, booking: bookingId }));

  try {
    await RoomNight.insertMany(rows, { ordered: true });
    return true;
  } catch (error) {
    // 11000 = duplicate key → some night is already booked by someone else
    if (error.code !== 11000) throw error;

    // Undo the nights we DID manage to insert before the error
    await RoomNight.deleteMany({ booking: bookingId, roomNumber });
    return false;
  }
};

/** Free the nights of a booking (all of them, or only for one room). */
export const releaseNights = async (bookingId, roomNumber) => {
  if (roomNumber) {
    await RoomNight.deleteMany({ booking: bookingId, roomNumber });
  } else {
    await RoomNight.deleteMany({ booking: bookingId });
  }
};

/** Room numbers that are taken on at least one night between checkIn and checkOut. */
export const getBusyRooms = async (checkIn, checkOut) => {
  const nights = listNights(checkIn, checkOut);
  const roomNumbers = await RoomNight.distinct("roomNumber", { date: { $in: nights } });
  return new Set(roomNumbers);
};

// ===========================================================================
// Create a booking
// ===========================================================================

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

  // ---- 7. Find a free room and reserve its nights ----
  const bookingId = new mongoose.Types.ObjectId(); // made now, so the room nights can point to it

  // Rooms to try, in order. If staff picked a room, try that one first.
  let roomsToTry = roomType.roomNumbers;
  if (input.roomNumber && roomType.roomNumbers.includes(input.roomNumber)) {
    const others = roomType.roomNumbers.filter((n) => n !== input.roomNumber);
    roomsToTry = [input.roomNumber, ...others];
  }

  const busyRooms = await getBusyRooms(checkIn, checkOut);
  let roomNumber = null;

  for (const candidate of roomsToTry) {
    if (busyRooms.has(candidate)) continue; // skip rooms we already know are taken

    // claimNights can still fail if someone booked this room a moment ago
    const gotIt = await claimNights(bookingId, candidate, checkIn, checkOut);
    if (gotIt) {
      roomNumber = candidate;
      break;
    }
  }

  if (!roomNumber) {
    throw new ApiError(409, `Sorry — no ${roomType.name} is free for those dates any more. Please choose another room or dates.`);
  }

  // ---- 8. Save the booking ----
  const payments = [];
  if (paid > 0) {
    payments.push({ amount: paid, method: payMethod, note: isStaff ? "Taken at desk" : "Online advance (demo)" });
  }

  // Demo: online payment is simulated, so it confirms instantly.
  // With a real payment gateway, set "Confirmed" when the gateway says the payment succeeded.
  const status = isStaff || payMethod !== "resort" ? "Confirmed" : "Pending";

  const bookingData = {
    _id: bookingId,
    roomTypeSlug: roomType.id,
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
  };

  try {
    return await saveWithUniqueCode(bookingData);
  } catch (error) {
    // Saving failed: give the room nights back so the room is free again
    await releaseNights(bookingId);
    throw error;
  }
};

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
 * Save a new booking with a random code.
 * If the code already exists (very unlikely), try again with a new code, up to 6 times.
 */
const saveWithUniqueCode = async (bookingData) => {
  const MAX_TRIES = 6;

  for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
    try {
      const doc = await Booking.create({ ...bookingData, code: makeBookingCode() });
      return toBooking(doc);
    } catch (error) {
      const isDuplicate = error.code === 11000;
      if (isDuplicate && attempt < MAX_TRIES) continue; // try another code
      throw error;
    }
  }
};
