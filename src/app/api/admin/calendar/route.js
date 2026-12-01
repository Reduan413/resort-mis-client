// Admin room calendar (login required).
// File path = URL:  src/app/api/admin/calendar/route.js  →  /api/admin/calendar
// The real work is done in src/server/controllers/dashboardController.js

import { getCalendar } from "@/server/controllers/dashboardController.js";
import { errorResponse } from "@/server/utils/errorResponse.js";
import { readQuery } from "@/server/utils/request.js";
import { requireAdmin } from "@/server/utils/requireAdmin.js";

// GET /api/admin/calendar?start=2026-12-01&days=21
// All rooms, plus the bookings in that date range.
export const GET = async (request) => {
  try {
    await requireAdmin(request);
    const query = readQuery(request);

    const result = await getCalendar(query);
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
};
