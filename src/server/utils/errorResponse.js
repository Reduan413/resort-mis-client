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

  // 2. Common MongoDB / Mongoose errors
  if (error.name === "ValidationError") {
    return Response.json({ error: error.message }, { status: 400 }); // a required field is missing / wrong
  }
  if (error.name === "CastError") {
    return Response.json({ error: "Not found." }, { status: 404 }); // an id in the URL has the wrong format
  }
  if (error.code === 11000) {
    return Response.json({ error: "That value already exists." }, { status: 409 }); // unique value already used
  }

  // 3. Anything else is a bug, a wrong setting, or the database is down
  console.error("[api]", error);

  // Check the error's name AND message: Mongoose's "can't reach the database" error is
  // named MongooseServerSelectionError, but its message doesn't contain that word.
  const databaseIsDown = /ECONNREFUSED|ServerSelection|MongoNetwork|whitelist/i.test(`${error.name} ${error.message}`);
  if (databaseIsDown) {
    return Response.json(
      { error: "Can't reach the database. In MongoDB Atlas, check Network Access (allow this server's IP) and MONGODB_URI." },
      { status: 503 },
    );
  }
  return Response.json({ error: "Server error." }, { status: 500 });
};
