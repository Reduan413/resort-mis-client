import { unstable_rethrow } from "next/navigation";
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

  // 2. Anything else is a bug, a wrong setting, or the data file can't be used
  console.error("[api]", error);

  // A setting in next.config.ts is missing (see checkEnv in config/env.js)
  if (String(error.message).startsWith("Please fix")) {
    return Response.json(
      { error: "The server is not set up yet: check ADMIN_PASSWORD and SESSION_SECRET in next.config.ts, then restart." },
      { status: 503 },
    );
  }

  // The data file can't be read or written (broken JSON, wrong folder, no permission, disk full)
  const dataFileProblem = /not valid JSON|EACCES|EPERM|ENOENT|EROFS|ENOSPC|EBUSY/i.test(`${error.code} ${error.message}`);
  if (dataFileProblem) {
    return Response.json({ error: "Can't read or save the data file (data/db.json). Check that it is valid and can be written." }, { status: 503 });
  }
  return Response.json({ error: "Server error." }, { status: 500 });
};
