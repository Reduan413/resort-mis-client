// ---------------------------------------------------------------------------
// User service: logic shared by authController (register) and userController
// (the "Admin users" page): checking the fields and creating an account.
// ---------------------------------------------------------------------------

import { randomUUID } from "node:crypto";
import { UNIQUE_VIOLATION, queryOne } from "../config/db.js";
import { ApiError } from "../utils/ApiError.js";
import { hashPassword } from "../utils/auth.js";
import { str } from "../utils/validate.js";

const EMAIL_TAKEN = "An account with this email already exists.";

/** What we tell the browser about a user (never the password hash). */
export const toUser = (row) => {
  return { id: String(row.id), name: row.name, email: row.email, createdAt: row.created_at };
};

/** Check and clean a name + email, or a 400 error. */
export const cleanProfile = (input) => {
  const name = str(input.name, 80);
  const email = str(input.email, 120).toLowerCase();

  if (!name) throw new ApiError(400, "Please enter a name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError(400, "Please enter a valid email address.");

  return { name, email };
};

/** Check a new password, or a 400 error. */
export const cleanPassword = (value) => {
  const password = String(value ?? "");
  if (password.length < 8) throw new ApiError(400, "Password must be at least 8 characters.");
  if (password.length > 200) throw new ApiError(400, "Password is too long.");
  return password;
};

/** Turn the database's "unique value already used" error into a friendly 409. */
export const emailTakenError = (err) => {
  return err.code === UNIQUE_VIOLATION ? new ApiError(409, EMAIL_TAKEN) : err;
};

/** Save a new user with a hashed password. The fields must already be cleaned. */
export const createUser = async ({ name, email, password }) => {
  // One account per email
  const existing = await queryOne(`SELECT id FROM users WHERE email = $1`, [email]);
  if (existing) throw new ApiError(409, EMAIL_TAKEN);

  try {
    return await queryOne(`INSERT INTO users (id, name, email, password_hash) VALUES ($1, $2, $3, $4) RETURNING *`, [
      randomUUID(),
      name,
      email,
      await hashPassword(password),
    ]);
  } catch (err) {
    // Two requests with the same email at the same moment: the UNIQUE rule refuses the second
    throw emailTakenError(err);
  }
};
