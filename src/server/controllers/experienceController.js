// ---------------------------------------------------------------------------
// Experience controller (admin): activities shown on the website.
// A simple example of the 4 CRUD actions: list, create, update, delete.
// ---------------------------------------------------------------------------

import { randomUUID } from "node:crypto";
import { query, queryOne } from "../config/db.js";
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
  const rows = await query(`SELECT * FROM experiences ORDER BY sort_order, created_at`);
  return rows.map(toExperience);
};

// POST /api/admin/experiences   body: { title, text, tag, photo }
export const createExperience = async (body) => {
  const data = cleanExperience(body);

  // New ones go to the end of the list: sort_order = how many there are now.
  // RETURNING * = give back the row that was just saved.
  const row = await queryOne(
    `INSERT INTO experiences (id, title, "text", tag, photo, sort_order)
     VALUES ($1, $2, $3, $4, $5, (SELECT COUNT(*) FROM experiences))
     RETURNING *`,
    [randomUUID(), data.title, data.text, data.tag, data.photo],
  );
  return toExperience(row);
};

// PUT /api/admin/experiences/:id
export const updateExperience = async (id, body) => {
  const data = cleanExperience(body);

  const row = await queryOne(`UPDATE experiences SET title = $2, "text" = $3, tag = $4, photo = $5 WHERE id = $1 RETURNING *`, [
    id,
    data.title,
    data.text,
    data.tag,
    data.photo,
  ]);
  if (!row) throw new ApiError(404, "Experience not found.");

  return toExperience(row);
};

// DELETE /api/admin/experiences/:id
export const deleteExperience = async (id) => {
  const deleted = await queryOne(`DELETE FROM experiences WHERE id = $1 RETURNING id`, [id]);
  if (!deleted) throw new ApiError(404, "Experience not found.");

  return { ok: true };
};
