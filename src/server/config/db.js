// ---------------------------------------------------------------------------
// The PostgreSQL connection.
//
// Express has a "server start" where you connect once. Next.js doesn't: each API
// route is loaded when its first request arrives. So every route calls
// `await connectDB()` before it uses the database.
//
// The real work is only done the FIRST time:
//   1. check the settings (DATABASE_URL, ...)
//   2. connect to PostgreSQL
//   3. create the tables if they don't exist yet (config/schema.js)
//   4. add the starter content if the database is empty (data/seed.js)
// After that, the same finished promise is returned straight away.
//
// How the rest of the code talks to the database:
//   const rows = await query("SELECT * FROM faqs WHERE id = $1", [id]);   → a list of rows
//   const row  = await queryOne("SELECT ...", [...]);                     → the first row, or null
// $1, $2, ... are placeholders. The values are sent separately, so text typed by
// a visitor can never change the SQL itself (no "SQL injection").
// ---------------------------------------------------------------------------

import pg from "pg";
import { seedDatabase } from "../data/seed.js";
import { checkEnv, config } from "./env.js";
import { CREATE_TABLES } from "./schema.js";

// PostgreSQL error codes we react to
export const UNIQUE_VIOLATION = "23505"; // a UNIQUE value / PRIMARY KEY already exists

// Keep the pool on `globalThis`. In development Next.js reloads our files after
// every save; a normal variable would be reset and we would open new connections each time.
const saved = (globalThis.resortDatabase ??= { pool: undefined, ready: undefined });

/** The connection pool: a few open connections that requests take turns using. */
const getPool = () => {
  saved.pool ??= new pg.Pool({
    connectionString: config.databaseUrl,
    max: 5,
    connectionTimeoutMillis: 8000, // give up after 8 seconds
  });
  return saved.pool;
};

export const connectDB = () => {
  saved.ready ??= (async () => {
    checkEnv();

    // Do the setup inside ONE transaction, on one connection.
    const client = await getPool().connect();
    try {
      await client.query("BEGIN");
      // If two servers start at the same moment, the second waits here until the first is done.
      await client.query("SELECT pg_advisory_xact_lock(727001)");

      for (const statement of CREATE_TABLES) {
        await client.query(statement);
      }
      await seedDatabase((text, params) => client.query(text, params).then((result) => result.rows));

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally {
      client.release();
    }

    console.log("✅ PostgreSQL connected");
  })().catch((error) => {
    saved.ready = undefined; // failed: try again on the next request
    throw error;
  });

  return saved.ready;
};

/** Run one SQL statement and get the rows back (a list of objects, one per row). */
export const query = async (text, params = []) => {
  await connectDB();
  const result = await getPool().query(text, params);
  return result.rows;
};

/** Like query(), but returns only the first row (or null when there is none). */
export const queryOne = async (text, params = []) => {
  const rows = await query(text, params);
  return rows[0] ?? null;
};
