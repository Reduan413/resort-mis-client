// Dates are stored as simple text "YYYY-MM-DD" (local time).
// Text dates are easy to read in the database and can be compared with < and >.

/** Date object → "2026-12-01" */
export const toISO = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/** "2026-12-01" → Date object */
export const fromISO = (text) => {
  const [year, month, day] = text.split("-").map(Number);
  return new Date(year, month - 1, day);
};

/** Today as "YYYY-MM-DD" */
export const today = () => {
  return toISO(new Date());
};

/** addDays("2026-12-01", 2) → "2026-12-03" */
export const addDays = (text, days) => {
  const date = fromISO(text);
  date.setDate(date.getDate() + days);
  return toISO(date);
};

/** Number of nights between check-in and check-out. */
export const nightsBetween = (checkIn, checkOut) => {
  const ONE_DAY_MS = 86_400_000;
  return Math.round((fromISO(checkOut).getTime() - fromISO(checkIn).getTime()) / ONE_DAY_MS);
};

/**
 * Every night of a stay.
 * listNights("2026-12-01", "2026-12-03") → ["2026-12-01", "2026-12-02"]
 * (the check-out day is not a night)
 */
export const listNights = (checkIn, checkOut) => {
  const nights = [];
  const count = nightsBetween(checkIn, checkOut);
  for (let i = 0; i < count; i++) {
    nights.push(addDays(checkIn, i));
  }
  return nights;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** monthName(12) → "Dec" */
export const monthName = (month) => {
  return MONTHS[(month - 1 + 12) % 12];
};
