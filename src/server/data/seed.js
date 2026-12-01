// Fill an EMPTY database with the starter content (called once from config/db.js).
// If the database already has content, nothing happens.

import { Experience } from "../models/Experience.js";
import { Faq } from "../models/Faq.js";
import { RoomType } from "../models/RoomType.js";
import { Settings } from "../models/Settings.js";
import { DEFAULT_CONTENT } from "./defaultContent.js";

export const seedDatabase = async () => {
  const alreadySeeded = await Settings.exists({ _id: "site" });
  if (alreadySeeded) return;

  console.log("🌱 Empty database: adding the starter content...");

  // 1. Website texts + pricing rules
  await Settings.create({ _id: "site", site: DEFAULT_CONTENT.site, pricing: DEFAULT_CONTENT.pricing });

  // 2. Room types (the starter data calls the slug "id")
  const rooms = DEFAULT_CONTENT.rooms.map((room, index) => {
    const { id, ...rest } = room;
    return { ...rest, slug: id, sortOrder: index };
  });
  await RoomType.insertMany(rooms);

  // 3. Experiences and FAQs
  await Experience.insertMany(DEFAULT_CONTENT.experiences.map((x, index) => ({ ...x, sortOrder: index })));
  await Faq.insertMany(DEFAULT_CONTENT.faqs.map((f, index) => ({ ...f, sortOrder: index })));
};
