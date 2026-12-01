// Quick check that the API is running.
// File path = URL:  src/app/api/health/route.js  →  /api/health

// GET /api/health
export const GET = () => {
  return Response.json({ ok: true });
};
