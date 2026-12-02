// ---------------------------------------------------------------------------
// Shared content helper, used by several controllers.
//
//   loadContent()  → everything the website shows, in one object
// ---------------------------------------------------------------------------

import { connectDB } from "../config/db.js";
import { DEFAULT_CONTENT } from "../data/defaultContent.js";

/** Everything the website shows: { site, pricing, rooms, experiences, faqs } */
export const loadContent = async () => {
  const data = await connectDB();

  // structuredClone = a full copy. Whoever gets it can change it freely
  // without accidentally changing the saved data.
  return structuredClone({
    // Start from the defaults and overwrite with what is saved,
    // so a newly added setting always has a value.
    site: { ...DEFAULT_CONTENT.site, ...data.settings.site },
    pricing: { ...DEFAULT_CONTENT.pricing, ...data.settings.pricing },
    rooms: data.rooms,
    experiences: data.experiences,
    faqs: data.faqs,
  });
};
