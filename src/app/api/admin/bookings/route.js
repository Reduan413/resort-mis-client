// Admin bookings (login required).
// File path = URL:  src/app/api/admin/bookings/route.js  →  /api/admin/bookings
// The real work is done in src/server/controllers/bookingController.js

import { createStaffBooking, listBookings } from "@/server/controllers/bookingController.js";
import { errorResponse } from "@/server/utils/errorResponse.js";
import { readBody, readQuery } from "@/server/utils/request.js";
import { requireAdmin } from "@/server/utils/requireAdmin.js";

// GET /api/admin/bookings?view=&status=&q=&from=&to=&limit=
// List bookings. All filters are optional.
export const GET = async (request) => {
  try {
    await requireAdmin(request);
    const query = readQuery(request);

    const result = await listBookings(query);
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
};

// POST /api/admin/bookings
// Staff add a phone / walk-in booking.
export const POST = async (request) => {
  try {
    await requireAdmin(request);
    const body = await readBody(request);

    const result = await createStaffBooking(body);
    return Response.json(result, { status: 201 }); // 201 = "created"
  } catch (error) {
    return errorResponse(error);
  }
};
