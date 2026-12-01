// ---------------------------------------------------------------------------
// All settings from the "env" block of client/next.config.ts in ONE place.
// Other files import `config` instead of reading process.env themselves.
// ---------------------------------------------------------------------------

export const config = {
  databaseUrl: process.env.DATABASE_URL,
  adminPassword: process.env.ADMIN_PASSWORD,
  sessionSecret: process.env.SESSION_SECRET,
  isProduction: process.env.NODE_ENV === "production",
};

/**
 * Called once, before the first database connection.
 * Stops with a clear message if a required setting is missing, instead of failing later.
 */
export const checkEnv = () => {
  const problems = [];

  if (!/^postgres(ql)?:\/\//.test(config.databaseUrl ?? "")) {
    problems.push("DATABASE_URL is missing (your PostgreSQL connection string, it starts with postgresql://)");
  }
  if (!config.adminPassword) problems.push("ADMIN_PASSWORD is missing (the code needed to register an admin account)");
  if (!config.sessionSecret || config.sessionSecret.length < 32) {
    problems.push("SESSION_SECRET is missing or shorter than 32 characters");
  }

  if (problems.length > 0) {
    throw new Error(`Please fix the "env" values in client/next.config.ts:\n  - ${problems.join("\n  - ")}`);
  }
};
