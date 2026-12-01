import type { NextConfig } from "next";

// The API (/api/*) is part of this app: see src/app/api/ (the routes) and src/server/ (the logic).
// No separate backend server is needed.
const nextConfig: NextConfig = {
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
