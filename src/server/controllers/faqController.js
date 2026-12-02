// ---------------------------------------------------------------------------
// FAQ controller (admin): questions & answers shown on the website.
// Same 4 CRUD actions as experienceController.js: list, create, update, delete.
// ---------------------------------------------------------------------------

import { randomUUID } from "node:crypto";
import { connectDB, saveDB } from "../config/db.js";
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
  const data = await connectDB();
  return data.faqs;
};

// POST /api/admin/faqs   body: { q, a }
export const createFaq = async (body) => {
  const fields = cleanFaq(body);
  const data = await connectDB();

  const faq = { id: randomUUID(), ...fields };
  data.faqs.push(faq); // new ones go to the end of the list
  await saveDB();

  return faq;
};

// PUT /api/admin/faqs/:id
export const updateFaq = async (id, body) => {
  const fields = cleanFaq(body);
  const data = await connectDB();

  const faq = data.faqs.find((f) => f.id === id);
  if (!faq) throw new ApiError(404, "FAQ not found.");

  Object.assign(faq, fields); // copy the new values into the saved one
  await saveDB();

  return faq;
};

// DELETE /api/admin/faqs/:id
export const deleteFaq = async (id) => {
  const data = await connectDB();

  const index = data.faqs.findIndex((f) => f.id === id);
  if (index === -1) throw new ApiError(404, "FAQ not found.");

  data.faqs.splice(index, 1); // remove 1 item at that position
  await saveDB();

  return { ok: true };
};
