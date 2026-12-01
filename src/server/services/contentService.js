// ---------------------------------------------------------------------------
// Shared content helpers, used by several controllers.
//
//   loadContent()  → everything the website shows, in one object
//   toRoom(), toExperience(), toFaq()  → turn a database document into the
//                                        shape the website expects
// ---------------------------------------------------------------------------

import { DEFAULT_CONTENT } from "../data/defaultContent.js";
import { Experience } from "../models/Experience.js";
import { Faq } from "../models/Faq.js";
import { RoomType } from "../models/RoomType.js";
import { Settings } from "../models/Settings.js";

/** Database room type → { id, name, basePrice, roomNumbers, ... } */
export const toRoom = (doc) => {
  return {
    id: doc.slug, // the website calls the slug "id"
    name: doc.name,
    tagline: doc.tagline ?? "",
    description: doc.description ?? "",
    basePrice: doc.basePrice,
    capacity: doc.capacity,
    size: doc.size ?? "",
    view: doc.view ?? "",
    amenities: doc.amenities ?? [],
    roomNumbers: doc.roomNumbers ?? [],
    photo: doc.photo ?? "",
    photo2: doc.photo2 ?? "",
  };
};

/** Database experience → { id, title, text, tag, photo } */
export const toExperience = (doc) => {
  return {
    id: String(doc._id),
    title: doc.title,
    text: doc.text ?? "",
    tag: doc.tag ?? "",
    photo: doc.photo ?? "",
  };
};

/** Database FAQ → { id, q, a } */
export const toFaq = (doc) => {
  return { id: String(doc._id), q: doc.q, a: doc.a };
};

/** Everything the website shows: { site, pricing, rooms, experiences, faqs } */
export const loadContent = async () => {
  // Run the 4 queries at the same time (faster than one after another)
  const order = { sortOrder: 1, createdAt: 1 };
  const [settings, rooms, experiences, faqs] = await Promise.all([
    Settings.findById("site").lean(),
    RoomType.find().sort(order).lean(),
    Experience.find().sort(order).lean(),
    Faq.find().sort(order).lean(),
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
