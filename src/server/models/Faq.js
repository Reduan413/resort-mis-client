import mongoose from "mongoose";

// A question & answer shown on the website.
const faqSchema = new mongoose.Schema(
  {
    q: { type: String, required: true, maxlength: 200 }, // question
    a: { type: String, required: true, maxlength: 1000 }, // answer
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

// In development Next.js reloads this file after every save. A model can only be
// created once, so reuse the existing one if it is already there.
export const Faq = mongoose.models.Faq || mongoose.model("Faq", faqSchema);
