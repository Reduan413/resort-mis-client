// ---------------------------------------------------------------------------
// User controller (admin): the staff accounts that can sign in to the admin panel.
// Same 4 CRUD actions as faqController.js: list, create, update, delete.
// (requireAdmin has already run, so `currentUser` is the signed-in admin.)
// ---------------------------------------------------------------------------

import { query, queryOne } from "../config/db.js";
import { cleanPassword, cleanProfile, createUser, emailTakenError, toUser } from "../services/userService.js";
import { ApiError } from "../utils/ApiError.js";
import { hashPassword } from "../utils/auth.js";

// GET /api/admin/users
export const listUsers = async () => {
  const docs = await query(`SELECT * FROM users ORDER BY created_at`);
  return docs.map(toUser);
};

// POST /api/admin/users   body: { name, email, password }
// A signed-in admin adds a colleague (no registration code needed).
export const createUserByAdmin = async (body) => {
  const profile = cleanProfile(body);
  const password = cleanPassword(body.password);

  const doc = await createUser({ ...profile, password });
  return toUser(doc);
};

// PUT /api/admin/users/:id   body: { name, email, password? }
// Leave `password` empty to keep the current one.
export const updateUser = async (id, body) => {
  const changes = cleanProfile(body);
  const newPasswordHash = body.password ? await hashPassword(cleanPassword(body.password)) : null;

  let doc;
  try {
    // COALESCE(a, b) = "a, or b when a is empty": no new password → keep the current one
    doc = await queryOne(
      `UPDATE users SET name = $2, email = $3, password_hash = COALESCE($4, password_hash)
       WHERE id = $1
       RETURNING *`,
      [id, changes.name, changes.email, newPasswordHash],
    );
  } catch (err) {
    throw emailTakenError(err); // the new email belongs to another account
  }
  if (!doc) throw new ApiError(404, "User not found.");

  return toUser(doc);
};

// DELETE /api/admin/users/:id
// The deleted user is signed out immediately (requireAdmin no longer finds the account).
export const deleteUser = async (id, currentUser) => {
  // You can't delete the account you are signed in with, so there is always at least one admin left.
  if (String(currentUser.id) === id) {
    throw new ApiError(400, "You can't delete your own account.");
  }

  const deleted = await queryOne(`DELETE FROM users WHERE id = $1 RETURNING id`, [id]);
  if (!deleted) throw new ApiError(404, "User not found.");

  return { ok: true };
};
