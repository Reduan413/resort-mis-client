// Fill an EMPTY database with the starter content (called once from config/db.js).
// If the database already has content, nothing happens.
//
// `run(sql, params)` is given by config/db.js: it runs the statement on the
// connection that is doing the start-up work.

import { DEFAULT_CONTENT } from "./defaultContent.js";

export const seedDatabase = async (run) => {
  // 1. Website texts + pricing rules.
  //    "ON CONFLICT DO NOTHING" = if the settings row is already there, insert nothing
  //    and return no row. That is how we know the database was already filled.
  const inserted = await run(
    `INSERT INTO settings (id, site, pricing) VALUES ('site', $1::jsonb, $2::jsonb)
     ON CONFLICT (id) DO NOTHING
     RETURNING id`,
    [JSON.stringify(DEFAULT_CONTENT.site), JSON.stringify(DEFAULT_CONTENT.pricing)],
  );
  if (inserted.length === 0) return;

  console.log("🌱 Empty database: adding the starter content...");

  // 2. Room types (the starter data calls the slug "id")
  for (const [index, room] of DEFAULT_CONTENT.rooms.entries()) {
    await run(
      `INSERT INTO room_types
         (slug, name, tagline, description, base_price, capacity, size, "view", amenities, room_numbers, photo, photo2, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::text[], $10::text[], $11, $12, $13)`,
      [
        room.id,
        room.name,
        room.tagline ?? "",
        room.description ?? "",
        room.basePrice,
        room.capacity,
        room.size ?? "",
        room.view ?? "",
        room.amenities ?? [],
        room.roomNumbers ?? [],
        room.photo ?? "",
        room.photo2 ?? "",
        index,
      ],
    );
  }

  // 3. Experiences and FAQs
  for (const [index, x] of DEFAULT_CONTENT.experiences.entries()) {
    await run(`INSERT INTO experiences (title, "text", tag, photo, sort_order) VALUES ($1, $2, $3, $4, $5)`, [
      x.title,
      x.text ?? "",
      x.tag ?? "",
      x.photo ?? "",
      index,
    ]);
  }
  for (const [index, f] of DEFAULT_CONTENT.faqs.entries()) {
    await run(`INSERT INTO faqs (q, a, sort_order) VALUES ($1, $2, $3)`, [f.q, f.a, index]);
  }
};
