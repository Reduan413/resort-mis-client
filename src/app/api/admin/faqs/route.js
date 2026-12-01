// Admin FAQs (login required).
// File path = URL:  src/app/api/admin/faqs/route.js  →  /api/admin/faqs
// The real work is done in src/server/controllers/faqController.js

import { createFaq, listFaqs } from "@/server/controllers/faqController.js";
import { errorResponse } from "@/server/utils/errorResponse.js";
import { readBody } from "@/server/utils/request.js";
import { requireAdmin } from "@/server/utils/requireAdmin.js";

// GET /api/admin/faqs
// List all FAQs.
export const GET = async (request) => {
  try {
    await requireAdmin(request);

    const result = await listFaqs();
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
};

// POST /api/admin/faqs
// Add a FAQ. body: { q, a }
export const POST = async (request) => {
  try {
    await requireAdmin(request);
    const body = await readBody(request);

    const result = await createFaq(body);
    return Response.json(result, { status: 201 }); // 201 = "created"
  } catch (error) {
    return errorResponse(error);
  }
};
