// ---------------------------------------------------------------------------
// Experience controller (admin): activities shown on the website.
// A simple example of the 4 CRUD actions: list, create, update, delete.
// ---------------------------------------------------------------------------

import { randomUUID } from "node:crypto";
import { connectDB, saveDB } from "../config/db.js";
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
  const data = await connectDB();
  return data.experiences;
};

// POST /api/admin/experiences   body: { title, text, tag, photo }
export const createExperience = async (body) => {
  const fields = cleanExperience(body);
  const data = await connectDB();

  const experience = { id: randomUUID(), ...fields };
  data.experiences.push(experience); // new ones go to the end of the list
  await saveDB();

  return experience;
};

// PUT /api/admin/experiences/:id
export const updateExperience = async (id, body) => {
  const fields = cleanExperience(body);
  const data = await connectDB();

  const experience = data.experiences.find((x) => x.id === id);
  if (!experience) throw new ApiError(404, "Experience not found.");

  Object.assign(experience, fields); // copy the new values into the saved one
  await saveDB();

  return experience;
};

// DELETE /api/admin/experiences/:id
export const deleteExperience = async (id) => {
  const data = await connectDB();

  const index = data.experiences.findIndex((x) => x.id === id);
  if (index === -1) throw new ApiError(404, "Experience not found.");

  data.experiences.splice(index, 1); // remove 1 item at that position
  await saveDB();

  return { ok: true };
};
