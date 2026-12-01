// Website texts + pricing rules (login required).
// File path = URL:  src/app/api/admin/settings/route.js  →  /api/admin/settings
// The real work is done in src/server/controllers/settingsController.js

import { getSettings, updateSettings } from "@/server/controllers/settingsController.js";
import { errorResponse } from "@/server/utils/errorResponse.js";
import { readBody } from "@/server/utils/request.js";
import { requireAdmin } from "@/server/utils/requireAdmin.js";

// GET /api/admin/settings
// → { site, pricing }
export const GET = async (request) => {
  try {
    await requireAdmin(request);

    const result = await getSettings();
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
};

// PUT /api/admin/settings
// Only the fields that are sent are changed. body: { site?, pricing? }
export const PUT = async (request) => {
  try {
    await requireAdmin(request);
    const body = await readBody(request);

    const result = await updateSettings(body);
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
};
