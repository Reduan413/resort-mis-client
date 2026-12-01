import mongoose from "mongoose";

// ---------------------------------------------------------------------------
// Room night: this is how we prevent double booking.
//
// When a room is booked, we save one RoomNight per night:
//   room 101 from Dec 1 to Dec 3  →  { 101, Dec 1 } and { 101, Dec 2 }
//
// The UNIQUE index on (roomNumber + date) means MongoDB refuses a second
// { 101, Dec 1 }. So even if two guests click "Book" at the exact same moment,
// only one of them can get the room.
// ---------------------------------------------------------------------------
const roomNightSchema = new mongoose.Schema({
  roomNumber: { type: String, required: true },
  date: { type: String, required: true }, // the night of "YYYY-MM-DD"
  booking: { type: mongoose.Schema.Types.ObjectId, required: true, index: true }, // which booking owns it
});

roomNightSchema.index({ roomNumber: 1, date: 1 }, { unique: true });

// In development Next.js reloads this file after every save. A model can only be
// created once, so reuse the existing one if it is already there.
export const RoomNight = mongoose.models.RoomNight || mongoose.model("RoomNight", roomNightSchema);
