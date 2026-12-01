// ---------------------------------------------------------------------------
// Room controller (admin): room types like "Deluxe Ocean View".
// Each room type has a list of real room numbers, e.g. ["201", "202"].
// ---------------------------------------------------------------------------

import { query, queryOne } from "../config/db.js";
import { loadContent, toRoom } from "../services/contentService.js";
import { ApiError } from "../utils/ApiError.js";
import { today } from "../utils/dates.js";
import { int, str } from "../utils/validate.js";

// ===========================================================================
// Helpers
// ===========================================================================

/** Check and clean the room type fields sent by the admin. */
const cleanRoom = (input) => {
  const name = str(input.name, 80);
  if (!name) throw new ApiError(400, "Room type needs a name.");

  // Room numbers: trim, remove empty ones, remove duplicates
  const cleanedNumbers = (input.roomNumbers ?? []).map((n) => str(n, 10)).filter((n) => n !== "");
  const roomNumbers = [...new Set(cleanedNumbers)];
  if (roomNumbers.length === 0) throw new ApiError(400, `${name}: add at least one room number.`);

  const amenities = (input.amenities ?? []).map((a) => str(a, 40)).filter((a) => a !== "");

  return {
    name,
    tagline: str(input.tagline, 120),
    description: str(input.description, 600),
    basePrice: int(input.basePrice, 1, 10_000_000),
    capacity: int(input.capacity, 1, 20),
    size: str(input.size, 20),
    view: str(input.view, 40),
    amenities,
    roomNumbers,
    photo: str(input.photo, 500),
    photo2: str(input.photo2, 500),
  };
};

/** "Deluxe Cottage!" → "deluxe-cottage" */
const makeSlug = (text) => {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-") // anything that is not a letter/number becomes "-"
    .replace(/^-|-$/g, ""); // remove "-" at the start and end
};

/** A room number (e.g. "101") can only belong to ONE room type. */
const checkRoomNumbersAreFree = async (roomNumbers, exceptSlug = null) => {
  // json_each() turns a saved list into rows, so the EXISTS part means:
  // "this room type has at least one room number that is also in our list $2"
  const otherType = await queryOne(
    `SELECT name, room_numbers FROM room_types
     WHERE ($1 IS NULL OR slug <> $1) -- ignore the room type we are editing
       AND EXISTS (
         SELECT 1 FROM json_each(room_types.room_numbers) AS theirs
         WHERE theirs.value IN (SELECT value FROM json_each($2))
       )
     LIMIT 1`,
    [exceptSlug, roomNumbers],
  );

  if (otherType) {
    const usedNumber = roomNumbers.find((n) => otherType.room_numbers.includes(n));
    throw new ApiError(409, `Room ${usedNumber} already belongs to ${otherType.name}.`);
  }
};

/**
 * Refuse to remove rooms that have current or upcoming guests.
 * Give EITHER { roomNumbers: ["101", ...] } OR { roomTypeSlug: "deluxe" }.
 */
const checkNoUpcomingBookings = async ({ roomNumbers = null, roomTypeSlug = null }, what) => {
  const booking = await queryOne(
    `SELECT code FROM bookings
     WHERE ($1 IS NULL OR room_number IN (SELECT value FROM json_each($1)))
       AND ($2 IS NULL OR room_type_slug = $2)
       AND check_out >= $3 -- stay not finished yet
       AND status IN ('Pending', 'Confirmed', 'Checked-in')
     LIMIT 1`,
    [roomNumbers, roomTypeSlug, today()],
  );

  if (booking) {
    throw new ApiError(409, `${what} has an upcoming booking (${booking.code}). Move or cancel it first.`);
  }
};

// ===========================================================================
// Routes
// ===========================================================================

// GET /api/admin/rooms
export const listRooms = async () => {
  const content = await loadContent();
  return content.rooms;
};

// POST /api/admin/rooms
// Create a room type. If no id is sent, it is made from the name.
export const createRoom = async (body) => {
  const slug = makeSlug(str(body.id || body.name, 40));
  if (!slug) throw new ApiError(400, "Room type needs an ID.");

  const data = cleanRoom(body);
  await checkRoomNumbersAreFree(data.roomNumbers);

  // New room types go to the end of the list: sort_order = how many there are now
  const row = await queryOne(
    `INSERT INTO room_types
       (slug, name, tagline, description, base_price, capacity, size, "view", amenities, room_numbers, photo, photo2, sort_order)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, (SELECT COUNT(*) FROM room_types))
     RETURNING *`,
    [slug, data.name, data.tagline, data.description, data.basePrice, data.capacity, data.size, data.view, data.amenities, data.roomNumbers, data.photo, data.photo2],
  );

  return toRoom(row);
};

// PUT /api/admin/rooms/:slug
// Update a room type. Fields that are not sent keep their current value.
export const updateRoom = async (slug, body) => {
  const existing = await queryOne(`SELECT * FROM room_types WHERE slug = $1`, [slug]);
  if (!existing) throw new ApiError(404, "Room type not found.");

  const data = cleanRoom({ ...toRoom(existing), ...body });
  await checkRoomNumbersAreFree(data.roomNumbers, slug);

  // If some room numbers were removed, make sure nobody is booked in them
  const removedNumbers = existing.room_numbers.filter((n) => !data.roomNumbers.includes(n));
  if (removedNumbers.length > 0) {
    await checkNoUpcomingBookings({ roomNumbers: removedNumbers }, `Room ${removedNumbers.join(", ")}`);
  }

  // RETURNING * = give back the row AFTER the update
  const updated = await queryOne(
    `UPDATE room_types
     SET name = $2, tagline = $3, description = $4, base_price = $5, capacity = $6, size = $7, "view" = $8,
         amenities = $9, room_numbers = $10, photo = $11, photo2 = $12
     WHERE slug = $1
     RETURNING *`,
    [slug, data.name, data.tagline, data.description, data.basePrice, data.capacity, data.size, data.view, data.amenities, data.roomNumbers, data.photo, data.photo2],
  );
  return toRoom(updated);
};

// DELETE /api/admin/rooms/:slug
// Refused while the room type has current or upcoming bookings.
export const deleteRoom = async (slug) => {
  await checkNoUpcomingBookings({ roomTypeSlug: slug }, "This room type");

  const { count } = await queryOne(`SELECT COUNT(*) AS count FROM room_types`);
  if (count <= 1) throw new ApiError(400, "Keep at least one room type.");

  const deleted = await query(`DELETE FROM room_types WHERE slug = $1 RETURNING slug`, [slug]);
  if (deleted.length === 0) throw new ApiError(404, "Room type not found.");

  return { ok: true };
};
