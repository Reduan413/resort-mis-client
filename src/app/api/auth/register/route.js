// Create an admin account.
// File path = URL:  src/app/api/auth/register/route.js  →  /api/auth/register
// The real work is done in src/server/controllers/authController.js

import { cookies } from "next/headers";
import { connectDB } from "@/server/config/db.js";
import { register } from "@/server/controllers/authController.js";
import { AUTH_COOKIE, LOGIN_DURATION_MS, cookieOptions } from "@/server/utils/auth.js";
import { errorResponse } from "@/server/utils/errorResponse.js";
import { readBody, readIp } from "@/server/utils/request.js";

// POST /api/auth/register   body: { name, email, password, code }
// `code` is the registration code (ADMIN_PASSWORD in next.config.ts).
// Signs the new user in right away, same answer as login.
export const POST = async (request) => {
  try {
    await connectDB();
    const body = await readBody(request);

    const result = await register(body, readIp(request)); // { token, expiresAt, user }

    // Put the token in a cookie. maxAge is in seconds.
    const cookieStore = await cookies();
    cookieStore.set(AUTH_COOKIE, result.token, { ...cookieOptions, maxAge: LOGIN_DURATION_MS / 1000 });

    return Response.json(result, { status: 201 }); // 201 = "created"
  } catch (error) {
    return errorResponse(error);
  }
};
