// Reads the website content from the Express backend (GET /api/content).
// Used by the homepage on the server, so visitors get a fully rendered page.

import axios from "axios";
import { DEFAULT_CONTENT } from "./defaults";
import type { SiteContent } from "./rooms";

// Where the backend runs. Set API_URL in client/.env.local (default: http://localhost:4000).
export const API_URL = process.env.API_URL || "http://localhost:4000";

/**
 * Get the content fresh from the backend on every request, so admin changes show up right away.
 * If the backend is not running, show the default content instead of an error page.
 */
export const getPublicContent = async (): Promise<SiteContent & { offline?: boolean }> => {
  try {
    // adapter "fetch": axios goes through Next's own fetch on the server, so the
    // request stays visible to Next's rendering/caching (cacheComponents is on).
    const response = await axios.get<SiteContent>(`${API_URL}/api/content`, { adapter: "fetch" });
    return response.data;
  } catch (error) {
    console.warn(`[content] backend unavailable at ${API_URL}, showing defaults:`, (error as Error).message);
    return { ...DEFAULT_CONTENT, offline: true };
  }
};
