// Website content (no login needed).
// File path = URL:  src/app/api/content/route.js  →  /api/content
// The real work is done in src/server/controllers/websiteController.js

import { connection } from "next/server";
import { connectDB } from "@/server/config/db.js";
import { getContent } from "@/server/controllers/websiteController.js";
import { errorResponse } from "@/server/utils/errorResponse.js";

// GET /api/content
// Everything the website shows: rooms, rates, texts, experiences, FAQs.
export const GET = async () => {
  try {
    await connection(); // always answer with fresh data (never a copy saved at build time)
    await connectDB();

    const result = await getContent();
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
};
