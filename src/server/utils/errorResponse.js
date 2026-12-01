import { unstable_rethrow } from "next/navigation";
import { INVALID_VALUE, UNIQUE_VIOLATION } from "../config/db.js";
import { ApiError } from "./ApiError.js";

/**
 * Turns ANY error into a JSON response: { "error": "message" }.
 *
 * Every route uses it the same way:
 *   try {
 *     ...do the work...
 *   } catch (error) {
 *     return errorResponse(error);
 *   }
 */
export const errorResponse = (error) => {
  // 0. Next.js sometimes uses a thrown "error" as an internal signal (not a real error).
  //    Those must be passed on to Next.js untouched; this line does that.
  unstable_rethrow(error);

  // 1. Our own errors: throw new ApiError(404, "...")
  if (error instanceof ApiError) {
    return Response.json({ error: error.message }, { status: error.status });
  }

  // 2. Common database errors (config/db.js sets error.code for them)
  if (error.code === UNIQUE_VIOLATION) {
    return Response.json({ error: "That value already exists." }, { status: 409 }); // unique value already used
  }
  if (error.code === INVALID_VALUE) {
    return Response.json({ error: "A value is missing or not allowed." }, { status: 400 }); // a CHECK / NOT NULL rule refused it
  }

  // 3. Anything else is a bug, a wrong setting, or the database file can't be used
  console.error("[api]", error);

  // A setting in next.config.ts is missing (see checkEnv in config/env.js)
  if (String(error.message).startsWith("Please fix")) {
    return Response.json(
      { error: "The server is not set up yet: check ADMIN_PASSWORD and SESSION_SECRET in next.config.ts, then restart." },
      { status: 503 },
    );
  }

  // The database file can't be opened or written (wrong folder, no permission, disk full, file busy)
  const databaseIsDown = /unable to open|readonly|read-only|disk|database is locked|EACCES|EPERM|ENOENT|EROFS/i.test(`${error.code} ${error.message}`);
  if (databaseIsDown) {
    return Response.json({ error: "Can't open the database file. Check that the data folder can be written." }, { status: 503 });
  }
  return Response.json({ error: "Server error." }, { status: 500 });
};
