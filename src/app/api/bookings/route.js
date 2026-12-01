// Guest bookings from the website (no login needed).
// File path = URL:  src/app/api/bookings/route.js  →  /api/bookings
// The real work is done in src/server/controllers/websiteController.js

import { connectDB } from "@/server/config/db.js";
import { createGuestBooking } from "@/server/controllers/websiteController.js";
import { errorResponse } from "@/server/utils/errorResponse.js";
import { readBody } from "@/server/utils/request.js";

// POST /api/bookings
// A guest books a room.
export const POST = async (request) => {
  try {
    await connectDB();
    const body = await readBody(request);

    const result = await createGuestBooking(body);
    return Response.json(result, { status: 201 }); // 201 = "created"
  } catch (error) {
    return errorResponse(error);
  }
};
