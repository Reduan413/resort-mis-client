// Who is signed in?
// File path = URL:  src/app/api/auth/me/route.js  →  /api/auth/me

import { toUser } from "@/server/services/userService.js";
import { errorResponse } from "@/server/utils/errorResponse.js";
import { requireAdmin } from "@/server/utils/requireAdmin.js";

// GET /api/auth/me
//   signed in     → 200 { admin: true, user: { id, name, email } }
//   not signed in → 401 { error: "Not signed in." }
export const GET = async (request) => {
  try {
    const user = await requireAdmin(request);

    return Response.json({ admin: true, user: toUser(user) });
  } catch (error) {
    return errorResponse(error);
  }
};
