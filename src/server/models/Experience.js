import mongoose from "mongoose";

// An activity shown on the website, e.g. "Reef snorkelling".
const experienceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, maxlength: 80 },
    text: { type: String, default: "", maxlength: 400 },
    tag: { type: String, default: "", maxlength: 60 }, // e.g. "Half day · ৳1,200"
    photo: { type: String, default: "" },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

// In development Next.js reloads this file after every save. A model can only be
// created once, so reuse the existing one if it is already there.
export const Experience = mongoose.models.Experience || mongoose.model("Experience", experienceSchema);
