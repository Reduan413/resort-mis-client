// Booking lookup for guests (no login needed).
// File path = URL:  src/app/api/bookings/lookup/route.js  →  /api/bookings/lookup
// The real work is done in src/server/controllers/websiteController.js

import { connectDB } from "@/server/config/db.js";
import { lookupBooking } from "@/server/controllers/websiteController.js";
import { errorResponse } from "@/server/utils/errorResponse.js";
import { readBody } from "@/server/utils/request.js";

// POST /api/bookings/lookup
// A guest checks their booking. body: { id, phone }
export const POST = async (request) => {
  try {
    await connectDB();
    const body = await readBody(request);

    const result = await lookupBooking(body);
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
};
