// ---------------------------------------------------------------------------
// User service: logic shared by authController (register) and userController
// (the "Admin users" page): checking the fields and creating an account.
// ---------------------------------------------------------------------------

import { randomUUID } from "node:crypto";
import { connectDB, saveDB } from "../config/db.js";
import { ApiError } from "../utils/ApiError.js";
import { hashPassword } from "../utils/auth.js";
import { str } from "../utils/validate.js";

export const EMAIL_TAKEN = "An account with this email already exists.";

/** What we tell the browser about a user (never the password hash). */
export const toUser = (user) => {
  return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt };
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

/** Save a new user with a hashed password. The fields must already be cleaned. */
export const createUser = async ({ name, email, password }) => {
  // Hash first (it is slow on purpose), so there is no `await` between the check and the save below
  const passwordHash = await hashPassword(password);
  const data = await connectDB();

  // One account per email
  if (data.users.some((u) => u.email === email)) throw new ApiError(409, EMAIL_TAKEN);

  const user = { id: randomUUID(), name, email, passwordHash, createdAt: new Date().toISOString() };
  data.users.push(user);
  await saveDB();

  return user;
};
