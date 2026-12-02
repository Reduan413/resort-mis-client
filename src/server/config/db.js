// ---------------------------------------------------------------------------
// The "database": ONE JSON file (data/db.json). No database server, no SQL.
//
// The file looks like this:
//   {
//     "settings":    { "site": {...}, "pricing": {...} },
//     "rooms":       [ { "id": "deluxe", "name": "...", "roomNumbers": ["201", "202"], ... } ],
//     "experiences": [ { "id": "...", "title": "...", ... } ],
//     "faqs":        [ { "id": "...", "q": "...", "a": "..." } ],
//     "users":       [ { "id": "...", "name": "...", "email": "...", "passwordHash": "..." } ],
//     "bookings":    [ { "id": "NCR-7KQ2M", "roomNumber": "201", "checkIn": "2026-12-01", ... } ]
//   }
// Lists are kept in the order they are shown (new items are added at the end).
//
// How the rest of the code uses it:
//   const data = await connectDB();     // the whole file as a normal JavaScript object
//   data.faqs.push({ ... });            // change it like any object / array
//   await saveDB();                     // write the file
//
// The data is kept in memory, so reading is instant. The file is only read again
// when it changed on disk (for example: you edited it by hand).
//
// IMPORTANT: between reading something and changing it, don't `await` anything.
// Plain JavaScript runs one piece at a time, so "check that the room is free, then
// add the booking" can't be interrupted by another request, as long as there is no
// `await` in between.
// ---------------------------------------------------------------------------

import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_CONTENT } from "../data/defaultContent.js";
import { checkEnv, config } from "./env.js";

// Keep the data on `globalThis`. In development Next.js reloads our files after
// every save; a normal variable would be reset and we would read the file again each time.
const saved = (globalThis.resortJsonStore ??= { data: undefined, fileTime: 0 });

const LISTS = ["rooms", "experiences", "faqs", "users", "bookings"];

/** The content of a brand-new database: the starter content, no users, no bookings. */
const makeStarterData = () => {
  return {
    settings: { site: DEFAULT_CONTENT.site, pricing: DEFAULT_CONTENT.pricing },
    rooms: DEFAULT_CONTENT.rooms,
    experiences: DEFAULT_CONTENT.experiences.map((x) => ({ id: randomUUID(), ...x })),
    faqs: DEFAULT_CONTENT.faqs.map((f) => ({ id: randomUUID(), ...f })),
    users: [],
    bookings: [],
  };
};

/** When was the file last changed? (0 = there is no file yet) */
const getFileTime = () => {
  try {
    return fs.statSync(config.databaseFile).mtimeMs;
  } catch {
    return 0;
  }
};

/** Write the data to the file. */
const writeFile = (data) => {
  const text = JSON.stringify(data, null, 2); // "2" = nicely indented, easy to read

  // Write to a temporary file first and then rename it over the real one.
  // That way a crash in the middle of writing can never leave a half-written db.json.
  const temporaryFile = `${config.databaseFile}.${process.pid}.tmp`;
  fs.writeFileSync(temporaryFile, text);
  try {
    fs.renameSync(temporaryFile, config.databaseFile);
  } catch {
    // Renaming can fail on Windows while another program has the file open: write directly instead
    fs.writeFileSync(config.databaseFile, text);
    fs.rmSync(temporaryFile, { force: true });
  }

  saved.fileTime = getFileTime();
};

/** Read the file (or create it with the starter content when it doesn't exist yet). */
const readFile = () => {
  checkEnv();
  fs.mkdirSync(path.dirname(config.databaseFile), { recursive: true });

  if (!fs.existsSync(config.databaseFile)) {
    console.log(`🌱 No data file yet: creating ${config.databaseFile} with the starter content...`);
    const starter = structuredClone(makeStarterData());
    writeFile(starter);
    return starter;
  }

  let data;
  try {
    data = JSON.parse(fs.readFileSync(config.databaseFile, "utf8"));
  } catch (error) {
    throw new Error(`The data file ${config.databaseFile} is not valid JSON: ${error.message}`);
  }

  // Make sure every part exists, so the rest of the code never has to check
  data.settings ??= {};
  for (const list of LISTS) {
    if (!Array.isArray(data[list])) data[list] = [];
  }

  saved.fileTime = getFileTime();
  return data;
};

/** Get the data. `async` so routes can write `await connectDB()`. */
export const connectDB = async () => {
  const changedOnDisk = getFileTime() !== saved.fileTime;
  if (!saved.data || changedOnDisk) {
    saved.data = readFile();
  }
  return saved.data;
};

/** Write the data to the file. Call it after every change. */
export const saveDB = async () => {
  if (!saved.data) return;
  try {
    writeFile(saved.data);
  } catch (error) {
    // Writing failed: forget what is in memory, so the next request reads the file again
    // and we never show changes that were not really saved.
    saved.data = undefined;
    throw error;
  }
};
