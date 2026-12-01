// Room availability (no login needed).
// File path = URL:  src/app/api/availability/route.js  →  /api/availability
// The real work is done in src/server/controllers/websiteController.js

import { connectDB } from "@/server/config/db.js";
import { getAvailability } from "@/server/controllers/websiteController.js";
import { errorResponse } from "@/server/utils/errorResponse.js";
import { readQuery } from "@/server/utils/request.js";

// GET /api/availability?checkIn=2026-12-01&checkOut=2026-12-03
// How many rooms of each type are free → { "deluxe": 3, "suite": 1, ... }
export const GET = async (request) => {
  try {
    await connectDB();
    const query = readQuery(request);

    const result = await getAvailability(query);
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
};
