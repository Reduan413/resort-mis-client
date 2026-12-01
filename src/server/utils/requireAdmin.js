import { queryOne } from "../config/db.js";
import { ApiError } from "./ApiError.js";
import { tokenFromRequest, verifyToken } from "./auth.js";

/**
 * Only signed-in staff may continue.
 *
 * Every /api/admin/... route starts with:
 *   await requireAdmin(request);
 * or, when it needs to know WHO is signed in:
 *   const user = await requireAdmin(request);
 *
 * Not signed in → it throws a 401 error and the route stops there.
 * (It also connects to the database, so admin routes don't call connectDB themselves.)
 */
export const requireAdmin = async (request) => {
  // 1. Is the token real and not expired?
  const userId = verifyToken(tokenFromRequest(request));
  if (!userId) throw new ApiError(401, "Not signed in.");

  // 2. Does the account still exist? (A deleted user loses access immediately.)
  //    (An id that doesn't even look like one of ours, e.g. from an old cookie, is refused too.)
  const looksLikeId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId);
  const user = looksLikeId ? await queryOne(`SELECT * FROM users WHERE id = $1`, [userId]) : null;
  if (!user) throw new ApiError(401, "Not signed in.");

  return user;
};
