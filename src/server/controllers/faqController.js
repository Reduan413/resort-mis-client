// ---------------------------------------------------------------------------
// FAQ controller (admin): questions & answers shown on the website.
// Same 4 CRUD actions as experienceController.js: list, create, update, delete.
// ---------------------------------------------------------------------------

import { Faq } from "../models/Faq.js";
import { toFaq } from "../services/contentService.js";
import { ApiError } from "../utils/ApiError.js";
import { str } from "../utils/validate.js";

/** Check and clean the fields sent by the admin. */
const cleanFaq = (input) => {
  const q = str(input.q, 200);
  const a = str(input.a, 1000);
  if (!q || !a) throw new ApiError(400, "Question and answer are both required.");
  return { q, a };
};

// GET /api/admin/faqs
export const listFaqs = async () => {
  const docs = await Faq.find().sort({ sortOrder: 1, createdAt: 1 }).lean();
  return docs.map(toFaq);
};

// POST /api/admin/faqs   body: { q, a }
export const createFaq = async (body) => {
  const data = cleanFaq(body);
  const count = await Faq.countDocuments(); // new ones go to the end of the list

  const doc = await Faq.create({ ...data, sortOrder: count });
  return toFaq(doc);
};

// PUT /api/admin/faqs/:id
export const updateFaq = async (id, body) => {
  const data = cleanFaq(body);

  const doc = await Faq.findByIdAndUpdate(id, data, { new: true }).lean();
  if (!doc) throw new ApiError(404, "FAQ not found.");

  return toFaq(doc);
};

// DELETE /api/admin/faqs/:id
export const deleteFaq = async (id) => {
  const deleted = await Faq.findByIdAndDelete(id);
  if (!deleted) throw new ApiError(404, "FAQ not found.");

  return { ok: true };
};
