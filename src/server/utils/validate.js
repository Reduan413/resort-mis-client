// Small helpers to clean and check values sent by the browser.
// Each one either returns a clean value or throws a 400 error with a friendly message.

import { ApiError } from "./ApiError.js";

/** Any value → trimmed string, cut to `max` characters. */
export const str = (value, max = 2000) => {
  return String(value ?? "").trim().slice(0, max);
};

/** Any value → whole number between `min` and `max`, or a 400 error. */
export const int = (value, min, max) => {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n) || n < min || n > max) {
    throw new ApiError(400, `Number must be between ${min} and ${max}.`);
  }
  return n;
};

/** Checks the value looks like a date "YYYY-MM-DD", or a 400 error. */
export const isoDate = (value, field = "date") => {
  const s = String(value ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    throw new ApiError(400, `Invalid ${field} (use YYYY-MM-DD).`);
  }
  return s;
};
