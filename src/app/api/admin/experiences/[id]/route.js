// One experience, found by its id (login required).
// File path = URL:  src/app/api/admin/experiences/[id]/route.js  →  /api/admin/experiences/:id
// The real work is done in src/server/controllers/experienceController.js

import { deleteExperience, updateExperience } from "@/server/controllers/experienceController.js";
import { errorResponse } from "@/server/utils/errorResponse.js";
import { readBody } from "@/server/utils/request.js";
import { requireAdmin } from "@/server/utils/requireAdmin.js";

// PUT /api/admin/experiences/:id
// Change an experience.
export const PUT = async (request, { params }) => {
  try {
    await requireAdmin(request);
    const { id } = await params;
    const body = await readBody(request);

    const result = await updateExperience(id, body);
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
};

// DELETE /api/admin/experiences/:id
// Delete an experience.
export const DELETE = async (request, { params }) => {
  try {
    await requireAdmin(request);
    const { id } = await params;

    const result = await deleteExperience(id);
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
};
