// ---------------------------------------------------------------------------
// The database: SQLite, through Node's built-in `node:sqlite` module.
//
// There is no database server and no extra npm package. The whole database is
// ONE file on disk (see config.databaseFile in config/env.js).
//
// Every API route calls `await connectDB()` before it uses the database.
// The real work is only done the FIRST time:
//   1. check the settings
//   2. open the database file (it is created if it doesn't exist)
//   3. create the tables if they don't exist yet (config/schema.js)
//   4. add the starter content if the database is empty (data/seed.js)
//
// How the rest of the code talks to the database:
//   const rows = await query("SELECT * FROM faqs WHERE id = $1", [id]);   → a list of rows
//   const row  = await queryOne("SELECT ...", [...]);                     → the first row, or null
// $1, $2, ... are placeholders. The values are sent separately, so text typed by
// a visitor can never change the SQL itself (no "SQL injection").
//
// Lists and objects are saved as JSON text (SQLite has no list type):
//   - when SAVING, a list/object in the values is turned into JSON text
//   - when READING, the columns named in JSON_COLUMNS are turned back
// In SQL, json_each($1) turns such a JSON list into rows, so
//   WHERE status IN (SELECT value FROM json_each($1))      means "status is in the list $1"
// ---------------------------------------------------------------------------

import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { seedDatabase } from "../data/seed.js";
import { checkEnv, config } from "./env.js";
import { CREATE_TABLES } from "./schema.js";

// What our code sees in `error.code` when a UNIQUE value / PRIMARY KEY already exists
export const UNIQUE_VIOLATION = "UNIQUE";
// ...and when a CHECK or NOT NULL rule refuses a value
export const INVALID_VALUE = "INVALID_VALUE";

// SQLite's own numbers for those errors (error.errcode)
const SQLITE_UNIQUE_ERRORS = [2067, 1555]; // unique index, primary key
const SQLITE_VALUE_ERRORS = [275, 1299]; // CHECK, NOT NULL

// Columns that hold JSON text
const JSON_COLUMNS = ["site", "pricing", "amenities", "room_numbers", "payments"];

// Keep the open database on `globalThis`. In development Next.js reloads our files after
// every save; a normal variable would be reset and we would open the file again each time.
const saved = (globalThis.resortDatabase ??= { db: undefined, ready: undefined });

/** A value from our code → a value SQLite can store. */
const toSqlValue = (value) => {
  if (value === undefined || value === null) return null;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (typeof value === "object") return JSON.stringify(value); // lists and objects → JSON text
  return value;
};

/** A row from SQLite → a normal object, with the JSON columns turned back into lists/objects. */
const fromSqlRow = (row) => {
  const result = { ...row };
  for (const column of JSON_COLUMNS) {
    if (typeof result[column] === "string") result[column] = JSON.parse(result[column]);
  }
  return result;
};

/** Run one SQL statement on an open database. `params` is a list: [value for $1, value for $2, ...] */
const run = (db, text, params = []) => {
  // SQLite wants the values by name: { $1: ..., $2: ... }
  const values = {};
  params.forEach((value, index) => {
    values[`$${index + 1}`] = toSqlValue(value);
  });

  try {
    const statement = db.prepare(text);
    const rows = params.length > 0 ? statement.all(values) : statement.all();
    return rows.map(fromSqlRow);
  } catch (error) {
    if (SQLITE_UNIQUE_ERRORS.includes(error.errcode)) error.code = UNIQUE_VIOLATION;
    if (SQLITE_VALUE_ERRORS.includes(error.errcode)) error.code = INVALID_VALUE;
    throw error;
  }
};

/** Open the database file, create the tables and add the starter content. */
const openDatabase = () => {
  checkEnv();

  fs.mkdirSync(path.dirname(config.databaseFile), { recursive: true });
  const db = new DatabaseSync(config.databaseFile);

  db.exec("PRAGMA busy_timeout = 8000"); // if the file is busy, wait up to 8 seconds instead of failing
  db.exec("PRAGMA journal_mode = WAL"); // readers and a writer don't block each other

  // Do the setup as ONE unit: either everything is created, or nothing.
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const statement of CREATE_TABLES) {
      db.exec(statement);
    }
    seedDatabase((text, params) => run(db, text, params));
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    db.close();
    throw error;
  }

  console.log(`✅ SQLite database ready (${config.databaseFile})`);
  return db;
};

// `async` so routes can keep writing `await connectDB()`.
export const connectDB = async () => {
  saved.db ??= openDatabase();
  return saved.db;
};

/** Run one SQL statement and get the rows back (a list of objects, one per row). */
export const query = async (text, params = []) => {
  const db = await connectDB();
  return run(db, text, params);
};

/** Like query(), but returns only the first row (or null when there is none). */
export const queryOne = async (text, params = []) => {
  const rows = await query(text, params);
  return rows[0] ?? null;
};
