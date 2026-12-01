// ---------------------------------------------------------------------------
// User service: logic shared by authController (register) and userController
// (the "Admin users" page): checking the fields and creating an account.
// ---------------------------------------------------------------------------

import { User } from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { hashPassword } from "../utils/auth.js";
import { str } from "../utils/validate.js";

const EMAIL_TAKEN = "An account with this email already exists.";

/** What we tell the browser about a user (never the password hash). */
export const toUser = (doc) => {
  return { id: String(doc._id), name: doc.name, email: doc.email, createdAt: doc.createdAt };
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

/** Turn MongoDB's "unique value already used" error into a friendly 409. */
export const emailTakenError = (err) => {
  return err.code === 11000 ? new ApiError(409, EMAIL_TAKEN) : err;
};

/** Save a new user with a hashed password. The fields must already be cleaned. */
export const createUser = async ({ name, email, password }) => {
  // One account per email
  if (await User.exists({ email })) throw new ApiError(409, EMAIL_TAKEN);

  try {
    return await User.create({ name, email, passwordHash: await hashPassword(password) });
  } catch (err) {
    // Two requests with the same email at the same moment: the unique index refuses the second
    throw emailTakenError(err);
  }
};
