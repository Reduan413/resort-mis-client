// ---------------------------------------------------------------------------
// The MongoDB connection.
//
// Express has a "server start" where you connect once. Next.js doesn't: each API
// route is loaded when its first request arrives. So every route calls
// `await connectDB()` before it uses the database.
//
// The real work is only done the FIRST time:
//   1. check the settings in .env.local
//   2. connect to MongoDB
//   3. add the starter content if the database is empty
// After that, the same finished promise is returned straight away.
// ---------------------------------------------------------------------------

import mongoose from "mongoose";
import { seedDatabase } from "../data/seed.js";
import { checkEnv, config } from "./env.js";

// Keep the promise on `globalThis`. In development Next.js reloads our files after
// every save; a normal variable would be reset and we would open a new connection each time.
const saved = (globalThis.resortDatabase ??= { ready: undefined });

export const connectDB = () => {
  saved.ready ??= (async () => {
    checkEnv();
    await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 8000 }); // give up after 8 seconds
    console.log(`✅ MongoDB connected (database: ${mongoose.connection.name})`);
    await seedDatabase();
  })().catch((error) => {
    saved.ready = undefined; // failed: try again on the next request
    throw error;
  });

  return saved.ready;
};
