// ---------------------------------------------------------------------------
// All settings in ONE place.
// ADMIN_PASSWORD and SESSION_SECRET come from the "env" block of client/next.config.ts.
// Other files import `config` instead of reading process.env themselves.
// ---------------------------------------------------------------------------

import os from "node:os";
import path from "node:path";

/**
 * Where the SQLite database file lives.
 *   - on your computer / a normal server:  <project>/data/resort.db
 *   - on Vercel: the project folder is read-only, only the temp folder can be written.
 *     NOTE: that temp folder is wiped regularly, so on Vercel the data does NOT last.
 *   - DATABASE_FILE (optional) overrides both.
 */
const findDatabaseFile = () => {
  if (process.env.DATABASE_FILE) return process.env.DATABASE_FILE;
  if (process.env.VERCEL) return path.join(os.tmpdir(), "resort.db");
  return path.join(process.cwd(), "data", "resort.db");
};

export const config = {
  databaseFile: findDatabaseFile(),
  adminPassword: process.env.ADMIN_PASSWORD,
  sessionSecret: process.env.SESSION_SECRET,
  isProduction: process.env.NODE_ENV === "production",
};

/**
 * Called once, before the database is opened.
 * Stops with a clear message if a required setting is missing, instead of failing later.
 */
export const checkEnv = () => {
  const problems = [];

  if (!config.adminPassword) problems.push("ADMIN_PASSWORD is missing (the code needed to register an admin account)");
  if (!config.sessionSecret || config.sessionSecret.length < 32) {
    problems.push("SESSION_SECRET is missing or shorter than 32 characters");
  }

  if (problems.length > 0) {
    throw new Error(`Please fix the "env" values in client/next.config.ts:\n  - ${problems.join("\n  - ")}`);
  }
};
