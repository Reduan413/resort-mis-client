// Reads the website content straight from the database.
// Used by the homepage on the server, so visitors get a fully rendered page.
// (It is the same data that GET /api/content sends.)

import { connection } from "next/server";
import { connectDB } from "@/server/config/db.js";
import { loadContent } from "@/server/services/contentService.js";
import { DEFAULT_CONTENT } from "./defaults";
import type { SiteContent } from "./rooms";

/**
 * Get the content fresh on every request, so admin changes show up right away.
 * If the database can't be reached, show the default content instead of an error page.
 */
export const getPublicContent = async (): Promise<SiteContent & { offline?: boolean }> => {
  // Tell Next.js: run this when a visitor asks for the page, not once at build time.
  await connection();

  try {
    await connectDB();
    const content = await loadContent();
    return content as SiteContent;
  } catch (error) {
    console.warn("[content] database unavailable, showing defaults:", (error as Error).message);
    return { ...DEFAULT_CONTENT, offline: true };
  }
};
