// Admin room types (login required).
// File path = URL:  src/app/api/admin/rooms/route.js  →  /api/admin/rooms
// The real work is done in src/server/controllers/roomController.js

import { createRoom, listRooms } from "@/server/controllers/roomController.js";
import { errorResponse } from "@/server/utils/errorResponse.js";
import { readBody } from "@/server/utils/request.js";
import { requireAdmin } from "@/server/utils/requireAdmin.js";

// GET /api/admin/rooms
// List all room types.
export const GET = async (request) => {
  try {
    await requireAdmin(request);

    const result = await listRooms();
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
};

// POST /api/admin/rooms
// Add a room type.
export const POST = async (request) => {
  try {
    await requireAdmin(request);
    const body = await readBody(request);

    const result = await createRoom(body);
    return Response.json(result, { status: 201 }); // 201 = "created"
  } catch (error) {
    return errorResponse(error);
  }
};
