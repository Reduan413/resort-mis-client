// ---------------------------------------------------------------------------
// Dashboard controller (admin): the home screen numbers and the room calendar.
// ---------------------------------------------------------------------------

import { Booking } from "../models/Booking.js";
import { RoomNight } from "../models/RoomNight.js";
import { OPEN_STATUSES, ROOM_HOLDING_STATUSES, toBooking } from "../services/bookingService.js";
import { loadContent } from "../services/contentService.js";
import { addDays, today } from "../utils/dates.js";
import { isoDate } from "../utils/validate.js";

// GET /api/admin/dashboard
// Today's arrivals/departures, in-house guests, pending bookings, money, 14-night occupancy.
export const getDashboard = async () => {
  const todayDate = today(); // "2026-11-25"
  const thisMonth = todayDate.slice(0, 7); // "2026-11"
  const in14Days = addDays(todayDate, 14);

  // 1. Total number of rooms in the resort
  const content = await loadContent();
  let totalRooms = 0;
  for (const roomType of content.rooms) {
    totalRooms += roomType.roomNumbers.length;
  }

  // 2. Run all queries at the same time (faster than one after another)
  const [arrivals, departures, inHouse, pending, recent, monthTotals, outstandingTotals, nightsPerDate] = await Promise.all([
    // Guests arriving today
    Booking.find({ checkIn: todayDate, status: { $in: ["Pending", "Confirmed"] } }).lean(),

    // Guests leaving today
    Booking.find({ checkOut: todayDate, status: "Checked-in" }).lean(),

    // Guests staying now
    Booking.find({ status: "Checked-in" }).lean(),

    // Bookings waiting for confirmation (next 10)
    Booking.find({ status: "Pending" }).sort({ checkIn: 1 }).limit(10).lean(),

    // Latest 6 bookings made
    Booking.find().sort({ createdAt: -1 }).limit(6).lean(),

    // This month: total booked and total collected
    Booking.aggregate([
      { $match: { checkIn: { $regex: `^${thisMonth}` }, status: { $in: ROOM_HOLDING_STATUSES } } },
      { $group: { _id: null, booked: { $sum: "$total" }, collected: { $sum: "$paid" } } },
    ]),

    // Money still owed on open bookings
    Booking.aggregate([
      { $match: { checkOut: { $gte: todayDate }, status: { $in: OPEN_STATUSES } } },
      { $group: { _id: null, due: { $sum: { $subtract: ["$total", "$paid"] } } } },
    ]),

    // How many rooms are booked on each of the next 14 nights → [{ _id: "2026-11-25", n: 7 }, ...]
    RoomNight.aggregate([
      { $match: { date: { $gte: todayDate, $lt: in14Days } } },
      { $group: { _id: "$date", n: { $sum: 1 } } },
    ]),
  ]);

  // 3. Occupancy for the next 14 nights (nights with no bookings get 0)
  const occupiedByDate = new Map();
  for (const row of nightsPerDate) {
    occupiedByDate.set(row._id, row.n);
  }

  const occupancy = [];
  for (let i = 0; i < 14; i++) {
    const date = addDays(todayDate, i);
    const occupied = occupiedByDate.get(date) ?? 0;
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
      bookedThisMonth: monthTotals[0]?.booked ?? 0,
      collectedThisMonth: monthTotals[0]?.collected ?? 0,
      outstanding: outstandingTotals[0]?.due ?? 0,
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

  // 2. A booking overlaps the range if it starts before the end AND ends after the start
  const docs = await Booking.find({
    checkIn: { $lt: end },
    checkOut: { $gt: start },
    status: { $in: ROOM_HOLDING_STATUSES },
  })
    .sort({ checkIn: 1 })
    .lean();

  // 3. One row per real room: { roomNumber: "101", roomTypeId: "standard", roomType: "Sea Breeze Standard" }
  const content = await loadContent();
  const rooms = [];
  for (const roomType of content.rooms) {
    for (const roomNumber of roomType.roomNumbers) {
      rooms.push({ roomNumber, roomTypeId: roomType.id, roomType: roomType.name });
    }
  }

  return { start, days, rooms, bookings: docs.map(toBooking) };
};
