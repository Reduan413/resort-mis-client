// Admin experiences (login required).
// File path = URL:  src/app/api/admin/experiences/route.js  →  /api/admin/experiences
// The real work is done in src/server/controllers/experienceController.js

import { createExperience, listExperiences } from "@/server/controllers/experienceController.js";
import { errorResponse } from "@/server/utils/errorResponse.js";
import { readBody } from "@/server/utils/request.js";
import { requireAdmin } from "@/server/utils/requireAdmin.js";

// GET /api/admin/experiences
// List all experiences.
export const GET = async (request) => {
  try {
    await requireAdmin(request);

    const result = await listExperiences();
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
};

// POST /api/admin/experiences
// Add an experience. body: { title, text, tag, photo }
export const POST = async (request) => {
  try {
    await requireAdmin(request);
    const body = await readBody(request);

    const result = await createExperience(body);
    return Response.json(result, { status: 201 }); // 201 = "created"
  } catch (error) {
    return errorResponse(error);
  }
};
