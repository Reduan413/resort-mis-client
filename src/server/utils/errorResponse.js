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

  // 2. Common PostgreSQL errors (error.code is a PostgreSQL error code)
  if (error.code === "22P02") {
    return Response.json({ error: "Not found." }, { status: 404 }); // an id in the URL has the wrong format
  }
  if (error.code === "23505") {
    return Response.json({ error: "That value already exists." }, { status: 409 }); // unique value already used
  }
  if (error.code === "23514" || error.code === "23502") {
    return Response.json({ error: "A value is missing or not allowed." }, { status: 400 }); // a CHECK / NOT NULL rule refused it
  }

  // 3. Anything else is a bug, a wrong setting, or the database is down
  console.error("[api]", error);

  const databaseIsDown = /ECONNREFUSED|ENOTFOUND|ETIMEDOUT|ECONNRESET|timeout|Connection terminated|password authentication/i.test(
    `${error.code} ${error.message}`,
  );
  if (databaseIsDown) {
    return Response.json({ error: "Can't reach the database. Check DATABASE_URL." }, { status: 503 });
  }
  return Response.json({ error: "Server error." }, { status: 500 });
};
