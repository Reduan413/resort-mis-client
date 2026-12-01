import type { NextConfig } from "next";

// Where the Express backend runs (see backend/). Set API_URL in .env.local to change it.
const API_URL = process.env.API_URL || "http://localhost:4000";

const nextConfig: NextConfig = {
  // Forward every /api/* request to the Express backend.
  // The browser only ever talks to this website, so the admin login cookie just works
  // and no CORS setup is needed.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }];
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
