// One FAQ, found by its id (login required).
// File path = URL:  src/app/api/admin/faqs/[id]/route.js  →  /api/admin/faqs/:id
// The real work is done in src/server/controllers/faqController.js

import { deleteFaq, updateFaq } from "@/server/controllers/faqController.js";
import { errorResponse } from "@/server/utils/errorResponse.js";
import { readBody } from "@/server/utils/request.js";
import { requireAdmin } from "@/server/utils/requireAdmin.js";

// PUT /api/admin/faqs/:id
// Change a FAQ.
export const PUT = async (request, { params }) => {
  try {
    await requireAdmin(request);
    const { id } = await params;
    const body = await readBody(request);

    const result = await updateFaq(id, body);
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
};

// DELETE /api/admin/faqs/:id
// Delete a FAQ.
export const DELETE = async (request, { params }) => {
  try {
    await requireAdmin(request);
    const { id } = await params;

    const result = await deleteFaq(id);
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
};
