// ---------------------------------------------------------------------------
// Dashboard controller (admin): the home screen numbers and the room calendar.
// ---------------------------------------------------------------------------

import { query } from "../config/db.js";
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
    query(`SELECT * FROM bookings WHERE check_in = $1 AND status IN ('Pending', 'Confirmed')`, [todayDate]),

    // Guests leaving today
    query(`SELECT * FROM bookings WHERE check_out = $1 AND status = 'Checked-in'`, [todayDate]),

    // Guests staying now
    query(`SELECT * FROM bookings WHERE status = 'Checked-in'`),

    // Bookings waiting for confirmation (next 10)
    query(`SELECT * FROM bookings WHERE status = 'Pending' ORDER BY check_in LIMIT 10`),

    // Latest 6 bookings made
    query(`SELECT * FROM bookings ORDER BY created_at DESC LIMIT 6`),

    // This month: total booked and total collected.
    // (SUM of nothing is NULL, COALESCE turns that into 0.)
    query(
      `SELECT COALESCE(SUM(total), 0) AS booked, COALESCE(SUM(paid), 0) AS collected
       FROM bookings
       WHERE check_in LIKE $1 AND status IN (SELECT value FROM json_each($2))`,
      [`${thisMonth}-%`, ROOM_HOLDING_STATUSES],
    ),

    // Money still owed on open bookings
    query(
      `SELECT COALESCE(SUM(total - paid), 0) AS due
       FROM bookings
       WHERE check_out >= $1 AND status IN (SELECT value FROM json_each($2))`,
      [todayDate, OPEN_STATUSES],
    ),

    // How many rooms are booked on each of the next 14 nights → [{ night: "2026-11-25", n: 7 }, ...]
    query(`SELECT night, COUNT(*) AS n FROM room_nights WHERE night >= $1 AND night < $2 GROUP BY night`, [todayDate, in14Days]),
  ]);

  // 3. Occupancy for the next 14 nights (nights with no bookings get 0)
  const occupiedByDate = new Map();
  for (const row of nightsPerDate) {
    occupiedByDate.set(row.night, row.n);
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
export const getCalendar = async (options) => {
  // 1. Read the query params (with defaults)
  const start = isoDate(options.start || today(), "start"); // default: today

  let days = Number(options.days) || 21; // default: 21 days
  if (days < 1) days = 1;
  if (days > 62) days = 62; // never more than ~2 months

  const end = addDays(start, days);

  // 2. A booking overlaps the range if it starts before the end AND ends after the start
  const docs = await query(
    `SELECT * FROM bookings
     WHERE check_in < $1 AND check_out > $2 AND status IN (SELECT value FROM json_each($3))
     ORDER BY check_in`,
    [end, start, ROOM_HOLDING_STATUSES],
  );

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
