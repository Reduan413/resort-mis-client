// One admin user, found by its id (login required).
// File path = URL:  src/app/api/admin/users/[id]/route.js  →  /api/admin/users/:id
// The real work is done in src/server/controllers/userController.js

import { deleteUser, updateUser } from "@/server/controllers/userController.js";
import { errorResponse } from "@/server/utils/errorResponse.js";
import { readBody } from "@/server/utils/request.js";
import { requireAdmin } from "@/server/utils/requireAdmin.js";

// PUT /api/admin/users/:id
// Change name / email. Leave `password` empty to keep the current one.
export const PUT = async (request, { params }) => {
  try {
    await requireAdmin(request);
    const { id } = await params;
    const body = await readBody(request);

    const result = await updateUser(id, body);
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
};

// DELETE /api/admin/users/:id
// Delete an admin user (you can't delete yourself).
export const DELETE = async (request, { params }) => {
  try {
    const user = await requireAdmin(request);
    const { id } = await params;

    const result = await deleteUser(id, user);
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
};
