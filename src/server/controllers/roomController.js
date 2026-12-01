// ---------------------------------------------------------------------------
// Room controller (admin): room types like "Deluxe Ocean View".
// Each room type has a list of real room numbers, e.g. ["201", "202"].
// ---------------------------------------------------------------------------

import { Booking } from "../models/Booking.js";
import { RoomType } from "../models/RoomType.js";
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
const checkRoomNumbersAreFree = async (roomNumbers, exceptSlug) => {
  const otherType = await RoomType.findOne({
    slug: { $ne: exceptSlug }, // ignore the room type we are editing
    roomNumbers: { $in: roomNumbers },
  }).lean();

  if (otherType) {
    const usedNumber = roomNumbers.find((n) => otherType.roomNumbers.includes(n));
    throw new ApiError(409, `Room ${usedNumber} already belongs to ${otherType.name}.`);
  }
};

/** Refuse to remove rooms that have current or upcoming guests. */
const checkNoUpcomingBookings = async (filter, what) => {
  const booking = await Booking.findOne({
    ...filter,
    checkOut: { $gte: today() }, // stay not finished yet
    status: { $in: ["Pending", "Confirmed", "Checked-in"] },
  }).lean();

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

  const count = await RoomType.countDocuments(); // new room types go to the end of the list
  const doc = await RoomType.create({ ...data, slug, sortOrder: count });

  return toRoom(doc);
};

// PUT /api/admin/rooms/:slug
// Update a room type. Fields that are not sent keep their current value.
export const updateRoom = async (slug, body) => {
  const existing = await RoomType.findOne({ slug }).lean();
  if (!existing) throw new ApiError(404, "Room type not found.");

  const data = cleanRoom({ ...toRoom(existing), ...body });
  await checkRoomNumbersAreFree(data.roomNumbers, slug);

  // If some room numbers were removed, make sure nobody is booked in them
  const removedNumbers = existing.roomNumbers.filter((n) => !data.roomNumbers.includes(n));
  if (removedNumbers.length > 0) {
    await checkNoUpcomingBookings({ roomNumber: { $in: removedNumbers } }, `Room ${removedNumbers.join(", ")}`);
  }

  // `new: true` = give back the document AFTER the update
  const updated = await RoomType.findOneAndUpdate({ slug }, data, { new: true }).lean();
  return toRoom(updated);
};

// DELETE /api/admin/rooms/:slug
// Refused while the room type has current or upcoming bookings.
export const deleteRoom = async (slug) => {
  await checkNoUpcomingBookings({ roomTypeSlug: slug }, "This room type");

  const count = await RoomType.countDocuments();
  if (count <= 1) throw new ApiError(400, "Keep at least one room type.");

  const result = await RoomType.deleteOne({ slug });
  if (result.deletedCount === 0) throw new ApiError(404, "Room type not found.");

  return { ok: true };
};
