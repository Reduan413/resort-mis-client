// Small helpers to read things from a request.
// (In Express these were req.body, req.query and req.ip.)

import { ApiError } from "./ApiError.js";

/** The JSON sent with a POST / PUT / PATCH request. Nothing sent → {}. */
export const readBody = async (request) => {
  const text = await request.text();
  if (!text) return {};
  if (text.length > 100_000) throw new ApiError(413, "Request body is too large.");

  let body;
  try {
    body = JSON.parse(text);
  } catch {
    throw new ApiError(400, "Request body must be JSON.");
  }

  // We always expect an object like { name: "..." }, never a plain number, text or list
  const isObject = typeof body === "object" && body !== null && !Array.isArray(body);
  return isObject ? body : {};
};

/** The URL ?params as an object:  /api/x?view=past&limit=10  →  { view: "past", limit: "10" } */
export const readQuery = (request) => {
  return Object.fromEntries(request.nextUrl.searchParams);
};

/** The visitor's IP address (used to slow down password guessing). */
export const readIp = (request) => {
  // Next.js / the hosting put the visitor's IP in this header: "visitor, proxy1, proxy2"
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  return forwarded.split(",")[0].trim() || "unknown";
};
