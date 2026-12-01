// ---------------------------------------------------------------------------
// FAQ controller (admin): questions & answers shown on the website.
// Same 4 CRUD actions as experienceController.js: list, create, update, delete.
// ---------------------------------------------------------------------------

import { randomUUID } from "node:crypto";
import { query, queryOne } from "../config/db.js";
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
  const rows = await query(`SELECT * FROM faqs ORDER BY sort_order, created_at`);
  return rows.map(toFaq);
};

// POST /api/admin/faqs   body: { q, a }
export const createFaq = async (body) => {
  const data = cleanFaq(body);

  // New ones go to the end of the list: sort_order = how many there are now
  const row = await queryOne(`INSERT INTO faqs (id, q, a, sort_order) VALUES ($1, $2, $3, (SELECT COUNT(*) FROM faqs)) RETURNING *`, [
    randomUUID(),
    data.q,
    data.a,
  ]);
  return toFaq(row);
};

// PUT /api/admin/faqs/:id
export const updateFaq = async (id, body) => {
  const data = cleanFaq(body);

  const row = await queryOne(`UPDATE faqs SET q = $2, a = $3 WHERE id = $1 RETURNING *`, [id, data.q, data.a]);
  if (!row) throw new ApiError(404, "FAQ not found.");

  return toFaq(row);
};

// DELETE /api/admin/faqs/:id
export const deleteFaq = async (id) => {
  const deleted = await queryOne(`DELETE FROM faqs WHERE id = $1 RETURNING id`, [id]);
  if (!deleted) throw new ApiError(404, "FAQ not found.");

  return { ok: true };
};
