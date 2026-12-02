// ---------------------------------------------------------------------------
// Dashboard controller (admin): the home screen numbers and the room calendar.
// ---------------------------------------------------------------------------

import { connectDB } from "../config/db.js";
import { OPEN_STATUSES, ROOM_HOLDING_STATUSES, toBooking } from "../services/bookingService.js";
import { loadContent } from "../services/contentService.js";
import { addDays, today } from "../utils/dates.js";
import { isoDate } from "../utils/validate.js";

/** Add up one number of every booking in a list:  sum(list, (b) => b.total) */
const sum = (list, getNumber) => {
  let total = 0;
  for (const item of list) total += getNumber(item);
  return total;
};

// GET /api/admin/dashboard
// Today's arrivals/departures, in-house guests, pending bookings, money, 14-night occupancy.
export const getDashboard = async () => {
  const todayDate = today(); // "2026-11-25"
  const thisMonth = todayDate.slice(0, 7); // "2026-11"

  // 1. Total number of rooms in the resort
  const content = await loadContent();
  let totalRooms = 0;
  for (const roomType of content.rooms) {
    totalRooms += roomType.roomNumbers.length;
  }

  const data = await connectDB();
  const bookings = data.bookings;

  // 2. The lists on the dashboard
  // Guests arriving today
  const arrivals = bookings.filter((b) => b.checkIn === todayDate && ["Pending", "Confirmed"].includes(b.status));

  // Guests leaving today
  const departures = bookings.filter((b) => b.checkOut === todayDate && b.status === "Checked-in");

  // Guests staying now
  const inHouse = bookings.filter((b) => b.status === "Checked-in");

  // Bookings waiting for confirmation (next 10)
  const pending = bookings
    .filter((b) => b.status === "Pending")
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn))
    .slice(0, 10);

  // Latest 6 bookings made
  const recent = [...bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);

  // 3. Money
  // This month: total booked and total collected
  const thisMonthBookings = bookings.filter((b) => b.checkIn.startsWith(thisMonth) && ROOM_HOLDING_STATUSES.includes(b.status));

  // Money still owed on open bookings
  const openBookings = bookings.filter((b) => b.checkOut >= todayDate && OPEN_STATUSES.includes(b.status));

  // 4. Occupancy for the next 14 nights: how many rooms are booked on each night
  const holdingBookings = bookings.filter((b) => ROOM_HOLDING_STATUSES.includes(b.status));

  const occupancy = [];
  for (let i = 0; i < 14; i++) {
    const date = addDays(todayDate, i);
    // A booking uses the night of `date` when it has arrived and not left yet
    const occupied = holdingBookings.filter((b) => b.checkIn <= date && date < b.checkOut).length;
    const pct = totalRooms > 0 ? Math.round((occupied / totalRooms) * 100) : 0;
    occupancy.push({ date, occupied, pct });
  }

  return {
    today: todayDate,
    totalRooms,
    arrivals: arrivals.map(toBooking),
    departures: departures.map(toBooking),
    inHouse: inHouse.map(toBooking),
    pending: pending.map(toBooking),
    recent: recent.map(toBooking),
    money: {
      bookedThisMonth: sum(thisMonthBookings, (b) => b.total),
      collectedThisMonth: sum(thisMonthBookings, (b) => b.paid),
      outstanding: sum(openBookings, (b) => b.total - b.paid),
    },
    occupancy,
  };
};

// GET /api/admin/calendar?start=2026-12-01&days=21
// All rooms, plus the bookings that overlap the days from `start` to `start + days`.
export const getCalendar = async (query) => {
  // 1. Read the query params (with defaults)
  const start = isoDate(query.start || today(), "start"); // default: today

  let days = Number(query.days) || 21; // default: 21 days
  if (days < 1) days = 1;
  if (days > 62) days = 62; // never more than ~2 months

  const end = addDays(start, days);

  // 2. One row per real room: { roomNumber: "101", roomTypeId: "standard", roomType: "Sea Breeze Standard" }
  const content = await loadContent();
  const rooms = [];
  for (const roomType of content.rooms) {
    for (const roomNumber of roomType.roomNumbers) {
      rooms.push({ roomNumber, roomTypeId: roomType.id, roomType: roomType.name });
    }
  }

  // 3. A booking overlaps the range if it starts before the end AND ends after the start
  const data = await connectDB();
  const bookings = data.bookings
    .filter((b) => b.checkIn < end && b.checkOut > start && ROOM_HOLDING_STATUSES.includes(b.status))
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn));

  return { start, days, rooms, bookings: bookings.map(toBooking) };
};
