# Nila Coral Resort — website + resort management (MVP)

Next.js 16 (App Router) + Tailwind CSS v4 frontend, REST API backend (Next.js route handlers) on MongoDB.

## Setup

1. Install dependencies: `npm install`
2. Create `.env.local` (see `.env.example`):
   - `MONGODB_URI` — local MongoDB (`mongodb://127.0.0.1:27017/nila-coral`) or a MongoDB Atlas connection string
   - `ADMIN_PASSWORD` — staff password for `/admin`
   - `SESSION_SECRET` — random string, 32+ characters
3. `npm run dev` → website at http://localhost:3000, admin at http://localhost:3000/admin

On first request the database is seeded with the default rooms, rates, experiences and FAQs (`src/lib/defaults.ts`).

## Structure

```
src/server/            backend: db connection, Mongoose models, auth, HTTP helpers
src/server/services/   business logic (booking engine, availability, content)
src/app/api/           REST endpoints (thin: validate → service → JSON)
src/app/admin/         admin panel (calls the API from the browser)
src/app/page.tsx       public website
src/lib/rooms.ts       shared types + pricing/date helpers
```

Double booking is prevented by a `roomnights` collection with a unique index on
`(roomNumber, date)`: a booking claims every night of its stay, and a racing request
for the same room/night fails at the database. Works on a standalone MongoDB.

## API

Errors are `{ "error": "message" }` with a 4xx/5xx status.

### Public

| Method | Path | Body / query | Returns |
|---|---|---|---|
| GET | `/api/content` | — | site texts, pricing rules, rooms, experiences, FAQs |
| GET | `/api/availability` | `?checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD` | `{ [roomTypeId]: freeRooms }` |
| POST | `/api/bookings` | `{ roomTypeId, checkIn, checkOut, guests, guest: { name, phone, email, requests }, payMethod: "resort"\|"bkash"\|"nagad"\|"card" }` | booking (201). Price is computed on the server. |
| POST | `/api/bookings/lookup` | `{ id, phone }` | limited booking view for the guest |

### Auth

| Method | Path | Notes |
|---|---|---|
| POST | `/api/auth/register` | `{ name, email, password, code }` → creates an admin account and signs in. `code` is the backend's `ADMIN_PASSWORD`. |
| POST | `/api/auth/login` | `{ email, password }` → sets httpOnly cookie and returns `{ token, expiresAt }`. 5 failures → 5 min lockout. |
| POST | `/api/auth/logout` | clears the cookie |
| GET | `/api/auth/me` | 200 if signed in, else 401 |

Admin endpoints accept the cookie **or** `Authorization: Bearer <token>`.

### Admin (`/api/admin/*`, auth required)

| Method | Path | Notes |
|---|---|---|
| GET | `/dashboard` | arrivals, departures, in-house, pending, money, 14-night occupancy |
| GET | `/bookings` | `?view=upcoming\|in-house\|past\|all&status=&q=&from=&to=&limit=` |
| POST | `/bookings` | walk-in/phone booking; may include `roomNumber` and `paid` |
| GET | `/bookings/:code` | one booking |
| PATCH | `/bookings/:code` | `{ status?, roomNumber?, payment?: { amount, method }, notes? }` |
| GET | `/calendar` | `?start=YYYY-MM-DD&days=21` |
| GET / PUT | `/settings` | `{ site, pricing }` (texts, contact, weekend/peak %, season, deposit %) |
| GET / POST | `/rooms` | room types |
| PUT / DELETE | `/rooms/:slug` | delete is refused while it has upcoming bookings |
| GET / POST | `/experiences` | |
| PUT / DELETE | `/experiences/:id` | |
| GET / POST | `/faqs` | |
| PUT / DELETE | `/faqs/:id` | |

Booking statuses: `Pending → Confirmed → Checked-in → Checked-out`, or `Cancelled` / `No-show`
(which free the room). Payment status is derived: `Unpaid` / `Partial` / `Paid`.

## Not done yet

- Real payment gateway (SSLCommerz / bKash) — online payment is simulated and confirms instantly
- Email/SMS confirmations
- Per-staff accounts and roles (currently one shared admin password)
- Housekeeping, extra charges (food, tours) and invoices from the plan's Phase 1
