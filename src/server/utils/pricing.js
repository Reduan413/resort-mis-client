// Season and price rules.
//
// `pricing` comes from the settings in the database and looks like:
//   { weekendPct: 20, peakPct: 30, peakStart: "12-20", peakEnd: "01-05",
//     depositPct: 30, seasonStartMonth: 11, seasonEndMonth: 3 }
//
// NOTE: the website (client/src/lib/rooms.ts) has the same rules so it can show prices
// instantly. If you change a rule here, change it there too. The price saved in a booking
// is ALWAYS the one calculated here on the server.

import { addDays, fromISO, listNights, monthName, nightsBetween } from "./dates.js";

/**
 * Is `value` between `start` and `end` (inclusive)?
 * Works when the range wraps around the new year, e.g. November → March.
 */
const inRange = (value, start, end) => {
  if (start <= end) return value >= start && value <= end;
  return value >= start || value <= end; // wraps around
};

/** Is the resort open on this date? */
export const isInSeason = (date, pricing) => {
  const month = fromISO(date).getMonth() + 1;
  return inRange(month, pricing.seasonStartMonth, pricing.seasonEndMonth);
};

/** Is this date in the peak period (e.g. "12-20" to "01-05")? */
const isPeak = (date, pricing) => {
  const monthDay = date.slice(5); // "2026-12-24" → "12-24"
  return inRange(monthDay, pricing.peakStart, pricing.peakEnd);
};

/** Friday and Saturday are the weekend in Bangladesh. */
const isWeekend = (date) => {
  const dayOfWeek = fromISO(date).getDay(); // 0 = Sunday ... 5 = Friday, 6 = Saturday
  return dayOfWeek === 5 || dayOfWeek === 6;
};

/** Price of one night. Peak price wins over weekend price. */
export const nightlyRate = (roomType, date, pricing) => {
  if (isPeak(date, pricing)) return Math.round(roomType.basePrice * (1 + pricing.peakPct / 100));
  if (isWeekend(date)) return Math.round(roomType.basePrice * (1 + pricing.weekendPct / 100));
  return roomType.basePrice;
};

/** Full price of a stay → { nights, total, deposit } */
export const quote = (roomType, checkIn, checkOut, pricing) => {
  let total = 0;
  for (const date of listNights(checkIn, checkOut)) {
    total += nightlyRate(roomType, date, pricing);
  }

  return {
    nights: nightsBetween(checkIn, checkOut),
    total,
    deposit: Math.round((total * pricing.depositPct) / 100), // advance paid online
  };
};

/**
 * Check the dates of a stay.
 * Returns an error message, or null when the dates are fine.
 */
export const validateStay = (checkIn, checkOut, earliestCheckIn, pricing) => {
  const DATE = /^\d{4}-\d{2}-\d{2}$/;
  if (!DATE.test(checkIn) || !DATE.test(checkOut)) return "Choose your dates.";
  if (checkIn < earliestCheckIn) return "Check-in can't be in the past.";

  const nights = nightsBetween(checkIn, checkOut);
  if (nights < 1) return "Check-out must be after check-in.";
  if (nights > 14) return "For stays longer than 14 nights, please contact us.";

  for (let i = 0; i < nights; i++) {
    if (!isInSeason(addDays(checkIn, i), pricing)) {
      const open = `${monthName(pricing.seasonStartMonth)} – ${monthName(pricing.seasonEndMonth)}`;
      return `We're open ${open}, when ships run to the island. Please pick dates in season.`;
    }
  }

  return null;
};
