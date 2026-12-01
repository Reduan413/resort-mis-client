// ---------------------------------------------------------------------------
// Shared content helpers, used by several controllers.
//
//   loadContent()  → everything the website shows, in one object
//   toRoom(), toExperience(), toFaq()  → turn a database row into the
//                                        shape the website expects
// ---------------------------------------------------------------------------

import { query, queryOne } from "../config/db.js";
import { DEFAULT_CONTENT } from "../data/defaultContent.js";

/** Database room type → { id, name, basePrice, roomNumbers, ... } */
export const toRoom = (row) => {
  return {
    id: row.slug, // the website calls the slug "id"
    name: row.name,
    tagline: row.tagline ?? "",
    description: row.description ?? "",
    basePrice: row.base_price,
    capacity: row.capacity,
    size: row.size ?? "",
    view: row.view ?? "",
    amenities: row.amenities ?? [],
    roomNumbers: row.room_numbers ?? [],
    photo: row.photo ?? "",
    photo2: row.photo2 ?? "",
  };
};

/** Database experience → { id, title, text, tag, photo } */
export const toExperience = (row) => {
  return {
    id: String(row.id),
    title: row.title,
    text: row.text ?? "",
    tag: row.tag ?? "",
    photo: row.photo ?? "",
  };
};

/** Database FAQ → { id, q, a } */
export const toFaq = (row) => {
  return { id: String(row.id), q: row.q, a: row.a };
};

/** Everything the website shows: { site, pricing, rooms, experiences, faqs } */
export const loadContent = async () => {
  // Run the 4 queries at the same time (faster than one after another)
  const [settings, rooms, experiences, faqs] = await Promise.all([
    queryOne(`SELECT site, pricing FROM settings WHERE id = 'site'`),
    query(`SELECT * FROM room_types ORDER BY sort_order, created_at`),
    query(`SELECT * FROM experiences ORDER BY sort_order, created_at`),
    query(`SELECT * FROM faqs ORDER BY sort_order, created_at`),
  ]);

  return {
    // Start from the defaults and overwrite with what is saved,
    // so a newly added setting always has a value.
    site: { ...DEFAULT_CONTENT.site, ...settings?.site },
    pricing: { ...DEFAULT_CONTENT.pricing, ...settings?.pricing },
    rooms: rooms.map(toRoom),
    experiences: experiences.map(toExperience),
    faqs: faqs.map(toFaq),
  };
};
