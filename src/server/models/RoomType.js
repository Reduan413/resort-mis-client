import mongoose from "mongoose";

// A kind of room, e.g. "Deluxe Ocean View".
// `roomNumbers` are the real rooms of this type, e.g. ["201", "202"].
const roomTypeSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true }, // e.g. "deluxe"
    name: { type: String, required: true, trim: true, maxlength: 80 },
    tagline: { type: String, default: "", maxlength: 120 },
    description: { type: String, default: "", maxlength: 600 },
    basePrice: { type: Number, required: true, min: 1 }, // BDT per night
    capacity: { type: Number, required: true, min: 1, max: 20 }, // max guests
    size: { type: String, default: "" },
    view: { type: String, default: "" },
    amenities: { type: [String], default: [] },
    roomNumbers: { type: [String], default: [] },
    photo: { type: String, default: "" },
    photo2: { type: String, default: "" },
    sortOrder: { type: Number, default: 0 }, // display order on the website
  },
  { timestamps: true },
);

// In development Next.js reloads this file after every save. A model can only be
// created once, so reuse the existing one if it is already there.
export const RoomType = mongoose.models.RoomType || mongoose.model("RoomType", roomTypeSchema);
