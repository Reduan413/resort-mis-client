// One booking, found by its code, e.g. NCR-7KQ2M (login required).
// File path = URL:  src/app/api/admin/bookings/[code]/route.js  →  /api/admin/bookings/:code
// The real work is done in src/server/controllers/bookingController.js

import { getBooking, updateBooking } from "@/server/controllers/bookingController.js";
import { errorResponse } from "@/server/utils/errorResponse.js";
import { readBody } from "@/server/utils/request.js";
import { requireAdmin } from "@/server/utils/requireAdmin.js";

// GET /api/admin/bookings/:code
// Show one booking.
export const GET = async (request, { params }) => {
  try {
    await requireAdmin(request);
    const { code } = await params;

    const result = await getBooking(code);
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
};

// PATCH /api/admin/bookings/:code
// Change status, room, payment or notes. Every field is optional.
export const PATCH = async (request, { params }) => {
  try {
    await requireAdmin(request);
    const { code } = await params;
    const body = await readBody(request);

    const result = await updateBooking(code, body);
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
};
