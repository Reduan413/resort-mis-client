// ---------------------------------------------------------------------------
// Admin accounts: passwords and login tokens
//
// How it works:
// 1. Every staff member has their own account in the "users" collection
//    (the users table, see config/schema.js): name, email and a HASHED password.
// 2. To create an account you need the registration code (ADMIN_PASSWORD in next.config.ts),
//    so strangers can't register themselves as admins.
// 3. After login we give them a "token" that looks like:
//      "<user id>.<expiry time>.<signature>"
//    The signature is made with SESSION_SECRET, so nobody can fake a token
//    without knowing the secret.
// 4. The token comes back on every request, either:
//      - in an httpOnly cookie (the admin panel in the browser), or
//      - in the header "Authorization: Bearer <token>" (other apps, e.g. a mobile app)
// ---------------------------------------------------------------------------

import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { config } from "../config/env.js";

const scryptAsync = promisify(scrypt);

export const AUTH_COOKIE = "ncr_admin"; // name of the login cookie
export const LOGIN_DURATION_MS = 12 * 60 * 60 * 1000; // stay logged in for 12 hours

/** Make a signature for some text using SESSION_SECRET (HMAC-SHA256). */
const sign = (text) => {
  return createHmac("sha256", config.sessionSecret).update(text).digest("base64url");
};

/**
 * Compare two strings safely.
 * A normal `a === b` stops at the first different letter, which leaks timing
 * information an attacker could measure. `timingSafeEqual` always takes the same time.
 */
const safeEqual = (a, b) => {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);
  if (bufferA.length !== bufferB.length) return false;
  return timingSafeEqual(bufferA, bufferB);
};

// ---------------------------------------------------------------------------
// Passwords
// ---------------------------------------------------------------------------

/**
 * Turn a password into a hash that is safe to store: "<salt>:<hash>" (both hex).
 * scrypt is slow on purpose, so a stolen database can't be brute-forced quickly.
 * The random salt makes two users with the same password get different hashes.
 */
export const hashPassword = async (password) => {
  const salt = randomBytes(16).toString("hex");
  const hash = await scryptAsync(password, salt, 64);
  return `${salt}:${hash.toString("hex")}`;
};

/** Does this password match the stored "<salt>:<hash>"? */
export const verifyPassword = async (password, stored) => {
  const [salt, hashHex] = String(stored ?? "").split(":");
  if (!salt || !hashHex) return false;

  const expected = Buffer.from(hashHex, "hex");
  const actual = await scryptAsync(password, salt, expected.length || 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
};

/** Is this the correct registration code (ADMIN_PASSWORD in next.config.ts)? */
export const checkRegistrationCode = (input) => {
  // Sign both first, so they always have the same length for safeEqual
  return safeEqual(sign(`code:${input}`), sign(`code:${config.adminPassword}`));
};

// ---------------------------------------------------------------------------
// Login tokens
// ---------------------------------------------------------------------------

/** Create a new login token for this user that expires in 12 hours. */
export const issueToken = (userId) => {
  const expiresAtMs = Date.now() + LOGIN_DURATION_MS;
  const payload = `${userId}.${expiresAtMs}`;
  const token = `${payload}.${sign(`admin:${payload}`)}`;
  return { token, expiresAt: new Date(expiresAtMs).toISOString() };
};

/**
 * Check a token. Returns the user id inside it, or null when the token is
 * missing, fake or expired.
 */
export const verifyToken = (token) => {
  if (!token) return null;

  const [userId, expiresAtMs, signature] = String(token).split(".");
  if (!userId || !expiresAtMs || !signature) return null; // wrong format
  if (!(Number(expiresAtMs) > Date.now())) return null; // expired

  // Re-make the signature and check that it matches
  if (!safeEqual(signature, sign(`admin:${userId}.${expiresAtMs}`))) return null;

  return userId;
};

/** Get the token from a request: first the Authorization header, then the cookie. */
export const tokenFromRequest = (request) => {
  const header = request.headers.get("authorization");
  if (header?.startsWith("Bearer ")) {
    return header.slice("Bearer ".length);
  }
  return request.cookies.get(AUTH_COOKIE)?.value;
};

/** Settings for the login cookie. */
export const cookieOptions = {
  httpOnly: true, // browser JavaScript can't read it (safer)
  sameSite: "lax", // not sent with requests coming from other websites
  secure: config.isProduction, // HTTPS only in production
  path: "/",
};
