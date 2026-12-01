// One room type, found by its slug, e.g. deluxe (login required).
// File path = URL:  src/app/api/admin/rooms/[slug]/route.js  →  /api/admin/rooms/:slug
// The real work is done in src/server/controllers/roomController.js

import { deleteRoom, updateRoom } from "@/server/controllers/roomController.js";
import { errorResponse } from "@/server/utils/errorResponse.js";
import { readBody } from "@/server/utils/request.js";
import { requireAdmin } from "@/server/utils/requireAdmin.js";

// PUT /api/admin/rooms/:slug
// Change a room type.
export const PUT = async (request, { params }) => {
  try {
    await requireAdmin(request);
    const { slug } = await params;
    const body = await readBody(request);

    const result = await updateRoom(slug, body);
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
};

// DELETE /api/admin/rooms/:slug
// Delete a room type (refused while it has upcoming bookings).
export const DELETE = async (request, { params }) => {
  try {
    await requireAdmin(request);
    const { slug } = await params;

    const result = await deleteRoom(slug);
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
};
