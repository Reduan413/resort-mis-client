// Admin dashboard (login required).
// File path = URL:  src/app/api/admin/dashboard/route.js  →  /api/admin/dashboard
// The real work is done in src/server/controllers/dashboardController.js

import { getDashboard } from "@/server/controllers/dashboardController.js";
import { errorResponse } from "@/server/utils/errorResponse.js";
import { requireAdmin } from "@/server/utils/requireAdmin.js";

// GET /api/admin/dashboard
// Today's arrivals/departures, in-house guests, pending bookings, money, 14-night occupancy.
export const GET = async (request) => {
  try {
    await requireAdmin(request);

    const result = await getDashboard();
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
};
