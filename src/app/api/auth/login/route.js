// Staff login.
// File path = URL:  src/app/api/auth/login/route.js  →  /api/auth/login
// The real work is done in src/server/controllers/authController.js

import { cookies } from "next/headers";
import { connectDB } from "@/server/config/db.js";
import { login } from "@/server/controllers/authController.js";
import { AUTH_COOKIE, LOGIN_DURATION_MS, cookieOptions } from "@/server/utils/auth.js";
import { errorResponse } from "@/server/utils/errorResponse.js";
import { readBody, readIp } from "@/server/utils/request.js";

// POST /api/auth/login   body: { email, password }
// Sets the login cookie (for the admin panel) and also returns { token } (for other apps).
export const POST = async (request) => {
  try {
    await connectDB();
    const body = await readBody(request);

    const result = await login(body, readIp(request)); // { token, expiresAt, user }

    // Put the token in a cookie. maxAge is in seconds.
    const cookieStore = await cookies();
    cookieStore.set(AUTH_COOKIE, result.token, { ...cookieOptions, maxAge: LOGIN_DURATION_MS / 1000 });

    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
};
