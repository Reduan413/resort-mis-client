import type { NextConfig } from "next";

// The API (/api/*) is part of this app: see src/app/api/ (the routes) and src/server/ (the logic).
// No separate backend server is needed.
const nextConfig: NextConfig = {
  // Database + admin settings (read in src/server/config/env.js).
  // SECRETS: never share this file or push it to a public repository,
  // and only read these in server code, never in a "use client" file.
  env: {
    MONGODB_URI: "mongodb+srv://reduanalidev413_db_user:zbYVl1a9LKIF3eL2@cluster0.iqvooxw.mongodb.net/resort-mis",
    ADMIN_PASSWORD: "Snkl4bfKrRFi",
    SESSION_SECRET: "k/CeH7mTd2J/oUSKKhd+lfHk/1EWZtv+8l+GxvVKfKy7qhHsaxwiPrvA25gCXCIz",
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Lets the dev server be opened from other devices on the LAN (e.g. a phone).
  allowedDevOrigins: ["192.168.*.*"],
  images: {
    loader: "custom",
    loaderFile: "./src/lib/unsplash-loader.ts",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
