// ---------------------------------------------------------------------------
// User controller (admin): the staff accounts that can sign in to the admin panel.
// Same 4 CRUD actions as faqController.js: list, create, update, delete.
// (requireAdmin has already run, so `currentUser` is the signed-in admin.)
// ---------------------------------------------------------------------------

import { connectDB, saveDB } from "../config/db.js";
import { EMAIL_TAKEN, cleanPassword, cleanProfile, createUser, toUser } from "../services/userService.js";
import { ApiError } from "../utils/ApiError.js";
import { hashPassword } from "../utils/auth.js";

// GET /api/admin/users
export const listUsers = async () => {
  const data = await connectDB();
  return data.users.map(toUser); // toUser leaves out the password hash
};

// POST /api/admin/users   body: { name, email, password }
// A signed-in admin adds a colleague (no registration code needed).
export const createUserByAdmin = async (body) => {
  const profile = cleanProfile(body);
  const password = cleanPassword(body.password);

  const user = await createUser({ ...profile, password });
  return toUser(user);
};

// PUT /api/admin/users/:id   body: { name, email, password? }
// Leave `password` empty to keep the current one.
export const updateUser = async (id, body) => {
  const profile = cleanProfile(body);
  // Hash first (it is slow on purpose), so there is no `await` between the checks and the save below
  const newPasswordHash = body.password ? await hashPassword(cleanPassword(body.password)) : null;

  const data = await connectDB();

  const user = data.users.find((u) => u.id === id);
  if (!user) throw new ApiError(404, "User not found.");

  // The new email must not belong to another account
  const emailUsedByOther = data.users.some((u) => u.id !== id && u.email === profile.email);
  if (emailUsedByOther) throw new ApiError(409, EMAIL_TAKEN);

  user.name = profile.name;
  user.email = profile.email;
  if (newPasswordHash) user.passwordHash = newPasswordHash;
  await saveDB();

  return toUser(user);
};

// DELETE /api/admin/users/:id
// The deleted user is signed out immediately (requireAdmin no longer finds the account).
export const deleteUser = async (id, currentUser) => {
  // You can't delete the account you are signed in with, so there is always at least one admin left.
  if (currentUser.id === id) {
    throw new ApiError(400, "You can't delete your own account.");
  }

  const data = await connectDB();

  const index = data.users.findIndex((u) => u.id === id);
  if (index === -1) throw new ApiError(404, "User not found.");

  data.users.splice(index, 1); // remove 1 item at that position
  await saveDB();

  return { ok: true };
};
