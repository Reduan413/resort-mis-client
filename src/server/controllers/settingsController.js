// ---------------------------------------------------------------------------
// Settings controller (admin): website texts + pricing rules.
// ---------------------------------------------------------------------------

import { query } from "../config/db.js";
import { loadContent } from "../services/contentService.js";
import { ApiError } from "../utils/ApiError.js";
import { int, str } from "../utils/validate.js";

// A month-day like "12-20" (December 20)
const MONTH_DAY_FORMAT = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

// GET /api/admin/settings  →  { site, pricing }
export const getSettings = async () => {
  const content = await loadContent();
  return { site: content.site, pricing: content.pricing };
};

// PUT /api/admin/settings   body: { site?, pricing? }
// Only the fields that are sent are changed.
export const updateSettings = async (input) => {
  const current = await loadContent();

  // 1. Website texts: only update the fields that were sent
  const site = { ...current.site };
  for (const key of Object.keys(site)) {
    const newValue = input.site?.[key];
    if (newValue !== undefined) {
      site[key] = str(newValue);
    }
  }

  // 2. Pricing: merge the new values into the current ones, then check them
  const merged = { ...current.pricing, ...input.pricing };

  if (!MONTH_DAY_FORMAT.test(String(merged.peakStart)) || !MONTH_DAY_FORMAT.test(String(merged.peakEnd))) {
    throw new ApiError(400, "Peak dates must be MM-DD, e.g. 12-20.");
  }

  const pricing = {
    weekendPct: int(merged.weekendPct, 0, 300), // extra % on Fri & Sat
    peakPct: int(merged.peakPct, 0, 300), // extra % on peak dates
    peakStart: String(merged.peakStart),
    peakEnd: String(merged.peakEnd),
    depositPct: int(merged.depositPct, 0, 100), // advance paid online
    seasonStartMonth: int(merged.seasonStartMonth, 1, 12),
    seasonEndMonth: int(merged.seasonEndMonth, 1, 12),
  };

  // 3. Save. "ON CONFLICT ... DO UPDATE" = create the row if it doesn't exist yet, otherwise update it
  await query(
    `INSERT INTO settings (id, site, pricing) VALUES ('site', $1::jsonb, $2::jsonb)
     ON CONFLICT (id) DO UPDATE SET site = EXCLUDED.site, pricing = EXCLUDED.pricing, updated_at = now()`,
    [JSON.stringify(site), JSON.stringify(pricing)],
  );
  return { site, pricing };
};
