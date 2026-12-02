import { connectDB } from "../config/db.js";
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
 */
export const requireAdmin = async (request) => {
  // 1. Is the token real and not expired?
  const userId = verifyToken(tokenFromRequest(request));
  if (!userId) throw new ApiError(401, "Not signed in.");

  // 2. Does the account still exist? (A deleted user loses access immediately.)
  const data = await connectDB();
  const user = data.users.find((u) => u.id === userId);
  if (!user) throw new ApiError(401, "Not signed in.");

  return user;
};
