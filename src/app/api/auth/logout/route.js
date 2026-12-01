// Staff logout.
// File path = URL:  src/app/api/auth/logout/route.js  →  /api/auth/logout

import { cookies } from "next/headers";
import { AUTH_COOKIE } from "@/server/utils/auth.js";
import { errorResponse } from "@/server/utils/errorResponse.js";

// POST /api/auth/logout
// Signs out by deleting the login cookie.
export const POST = async () => {
  try {
    const cookieStore = await cookies();
    cookieStore.delete(AUTH_COOKIE);

    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
};
