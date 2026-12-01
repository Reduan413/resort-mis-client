// ---------------------------------------------------------------------------
// Auth controller: staff register / login.
// (How passwords and login tokens work is explained in utils/auth.js.)
//
// Both functions return { token, expiresAt, user }. The route files in
// src/app/api/auth/ put the token in the login cookie.
// ---------------------------------------------------------------------------

import { queryOne } from "../config/db.js";
import { cleanPassword, cleanProfile, createUser, toUser } from "../services/userService.js";
import { ApiError } from "../utils/ApiError.js";
import { checkRegistrationCode, hashPassword, issueToken, verifyPassword } from "../utils/auth.js";
import { str } from "../utils/validate.js";

// Simple protection against guessing (passwords and the registration code):
// after 5 wrong tries from the same IP, that IP is blocked for 5 minutes.
// (Kept in memory, so it resets when the server restarts.)
const MAX_FAILURES = 5;
const LOCK_TIME_MS = 5 * 60 * 1000;
const failures = new Map(); // ip → { count, lockedUntil }

/** Stop right away if this IP is blocked at the moment. */
const checkNotLocked = (ip) => {
  const record = failures.get(ip);
  if (record && record.lockedUntil > Date.now()) {
    throw new ApiError(429, "Too many attempts. Try again in a few minutes.");
  }
};

/** Count a wrong try, lock the IP after too many, then answer with a 401 error. */
const failAttempt = async (ip, message) => {
  const count = (failures.get(ip)?.count ?? 0) + 1;
  const lockedUntil = count >= MAX_FAILURES ? Date.now() + LOCK_TIME_MS : 0;
  failures.set(ip, { count, lockedUntil });

  // Wait a little before answering, to slow down guessing
  await new Promise((resolve) => setTimeout(resolve, 600));

  throw new ApiError(401, message);
};

/** The answer for a successful login: a new token + who signed in. */
const loginResult = (user) => {
  const { token, expiresAt } = issueToken(String(user.id));
  return { token, expiresAt, user: toUser(user) };
};

// Used when someone logs in with an email that has no account: we still check a
// password hash, so the answer takes equally long and doesn't reveal which emails exist.
const dummyHash = hashPassword("no-such-user");

// POST /api/auth/register   body: { name, email, password, code }
// Creates a new admin account. `code` is the registration code (ADMIN_PASSWORD in next.config.ts).
// Signs the new user in right away, same answer as login.
export const register = async (body, ip) => {
  checkNotLocked(ip);

  // 1. Check and clean the fields
  const profile = cleanProfile(body);
  const password = cleanPassword(body.password);

  // 2. Only people who know the registration code may create an admin account
  if (!checkRegistrationCode(String(body.code ?? ""))) {
    await failAttempt(ip, "Wrong registration code.");
  }

  // 3. Save the user (one account per email, with a hashed password) and sign them in
  const user = await createUser({ ...profile, password });

  failures.delete(ip);
  return loginResult(user);
};

// POST /api/auth/login   body: { email, password }
export const login = async (body, ip) => {
  // 1. Is this IP blocked right now?
  checkNotLocked(ip);

  // 2. Find the user and check the password
  const email = str(body.email, 120).toLowerCase();
  const password = String(body.password ?? "").slice(0, 200);

  const user = email ? await queryOne(`SELECT * FROM users WHERE email = $1`, [email]) : null;
  const passwordOk = await verifyPassword(password, user ? user.password_hash : await dummyHash);

  if (!user || !passwordOk) {
    // Same message for "no such email" and "wrong password", so nobody can test which emails exist
    await failAttempt(ip, "Wrong email or password.");
  }

  // 3. Correct: forget old failures and create a token
  failures.delete(ip);
  return loginResult(user);
};
