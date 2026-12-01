// Admin users: the staff accounts that can sign in (login required).
// File path = URL:  src/app/api/admin/users/route.js  →  /api/admin/users
// The real work is done in src/server/controllers/userController.js

import { createUserByAdmin, listUsers } from "@/server/controllers/userController.js";
import { errorResponse } from "@/server/utils/errorResponse.js";
import { readBody } from "@/server/utils/request.js";
import { requireAdmin } from "@/server/utils/requireAdmin.js";

// GET /api/admin/users
// List all admin users.
export const GET = async (request) => {
  try {
    await requireAdmin(request);

    const result = await listUsers();
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
};

// POST /api/admin/users
// Add an admin user. body: { name, email, password }
export const POST = async (request) => {
  try {
    await requireAdmin(request);
    const body = await readBody(request);

    const result = await createUserByAdmin(body);
    return Response.json(result, { status: 201 }); // 201 = "created"
  } catch (error) {
    return errorResponse(error);
  }
};
