// ---------------------------------------------------------------------------
// Room controller (admin): room types like "Deluxe Ocean View".
// Each room type has a list of real room numbers, e.g. ["201", "202"].
// ---------------------------------------------------------------------------

import { connectDB, saveDB } from "../config/db.js";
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
const checkRoomNumbersAreFree = (data, roomNumbers, exceptId) => {
  for (const otherType of data.rooms) {
    if (otherType.id === exceptId) continue; // ignore the room type we are editing

    const usedNumber = roomNumbers.find((n) => otherType.roomNumbers.includes(n));
    if (usedNumber) {
      throw new ApiError(409, `Room ${usedNumber} already belongs to ${otherType.name}.`);
    }
  }
};

/**
 * Refuse to remove rooms that have current or upcoming guests.
 * `isAffected` says which bookings to look at:  (booking) => true / false
 */
const checkNoUpcomingBookings = (data, isAffected, what) => {
  const todayDate = today();

  const booking = data.bookings.find((b) => {
    const stayNotFinished = b.checkOut >= todayDate;
    const isOpen = ["Pending", "Confirmed", "Checked-in"].includes(b.status);
    return isAffected(b) && stayNotFinished && isOpen;
  });

  if (booking) {
    throw new ApiError(409, `${what} has an upcoming booking (${booking.id}). Move or cancel it first.`);
  }
};

// ===========================================================================
// Routes
// ===========================================================================

// GET /api/admin/rooms
export const listRooms = async () => {
  const data = await connectDB();
  return data.rooms;
};

// POST /api/admin/rooms
// Create a room type. If no id is sent, it is made from the name.
export const createRoom = async (body) => {
  const id = makeSlug(str(body.id || body.name, 40));
  if (!id) throw new ApiError(400, "Room type needs an ID.");

  const fields = cleanRoom(body);
  const data = await connectDB();

  if (data.rooms.some((t) => t.id === id)) {
    throw new ApiError(409, `A room type with the ID "${id}" already exists.`);
  }
  checkRoomNumbersAreFree(data, fields.roomNumbers);

  const room = { id, ...fields };
  data.rooms.push(room); // new room types go to the end of the list
  await saveDB();

  return room;
};

// PUT /api/admin/rooms/:slug
// Update a room type. Fields that are not sent keep their current value.
export const updateRoom = async (id, body) => {
  const data = await connectDB();

  const room = data.rooms.find((t) => t.id === id);
  if (!room) throw new ApiError(404, "Room type not found.");

  const fields = cleanRoom({ ...room, ...body });
  checkRoomNumbersAreFree(data, fields.roomNumbers, id);

  // If some room numbers were removed, make sure nobody is booked in them
  const removedNumbers = room.roomNumbers.filter((n) => !fields.roomNumbers.includes(n));
  if (removedNumbers.length > 0) {
    checkNoUpcomingBookings(data, (b) => removedNumbers.includes(b.roomNumber), `Room ${removedNumbers.join(", ")}`);
  }

  Object.assign(room, fields); // copy the new values into the saved one (the id stays the same)
  await saveDB();

  return room;
};

// DELETE /api/admin/rooms/:slug
// Refused while the room type has current or upcoming bookings.
export const deleteRoom = async (id) => {
  const data = await connectDB();

  checkNoUpcomingBookings(data, (b) => b.roomTypeId === id, "This room type");

  if (data.rooms.length <= 1) throw new ApiError(400, "Keep at least one room type.");

  const index = data.rooms.findIndex((t) => t.id === id);
  if (index === -1) throw new ApiError(404, "Room type not found.");

  data.rooms.splice(index, 1); // remove 1 item at that position
  await saveDB();

  return { ok: true };
};
