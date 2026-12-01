// ---------------------------------------------------------------------------
// Experience controller (admin): activities shown on the website.
// A simple example of the 4 CRUD actions: list, create, update, delete.
// ---------------------------------------------------------------------------

import { Experience } from "../models/Experience.js";
import { toExperience } from "../services/contentService.js";
import { ApiError } from "../utils/ApiError.js";
import { str } from "../utils/validate.js";

/** Check and clean the fields sent by the admin. */
const cleanExperience = (input) => {
  const title = str(input.title, 80);
  if (!title) throw new ApiError(400, "Experience needs a title.");

  return {
    title,
    text: str(input.text, 400),
    tag: str(input.tag, 60),
    photo: str(input.photo, 500),
  };
};

// GET /api/admin/experiences
export const listExperiences = async () => {
  const docs = await Experience.find().sort({ sortOrder: 1, createdAt: 1 }).lean();
  return docs.map(toExperience);
};

// POST /api/admin/experiences   body: { title, text, tag, photo }
export const createExperience = async (body) => {
  const data = cleanExperience(body);
  const count = await Experience.countDocuments(); // new ones go to the end of the list

  const doc = await Experience.create({ ...data, sortOrder: count });
  return toExperience(doc);
};

// PUT /api/admin/experiences/:id
export const updateExperience = async (id, body) => {
  const data = cleanExperience(body);

  // `new: true` = give back the document AFTER the update
  const doc = await Experience.findByIdAndUpdate(id, data, { new: true }).lean();
  if (!doc) throw new ApiError(404, "Experience not found.");

  return toExperience(doc);
};

// DELETE /api/admin/experiences/:id
export const deleteExperience = async (id) => {
  const deleted = await Experience.findByIdAndDelete(id);
  if (!deleted) throw new ApiError(404, "Experience not found.");

  return { ok: true };
};
