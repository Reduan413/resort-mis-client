# Nila Coral Resort — website + resort management (MVP)

Next.js 16 (App Router) + Tailwind CSS v4 frontend, REST API backend (Next.js route handlers) on SQLite (Node's built-in `node:sqlite`, no database server and no extra package).

## Setup

1. Install dependencies: `npm install`
2. Fill in the `env` block in `next.config.ts` (see `.env.example` for what each value is):
   - `ADMIN_PASSWORD` — registration code, needed to create an admin account at `/admin/register`
   - `SESSION_SECRET` — random string, 32+ characters
3. `npm run dev` → website at http://localhost:3000, admin at http://localhost:3000/admin

That is all: the API runs inside this app, so there is **no separate backend server** to start.
(The old Express version is still in `../backend` for reference; it is not used.)

On the first request with an **empty** database, the starter rooms, rates, experiences and FAQs
from `src/server/data/defaultContent.js` are added automatically.

## Structure

```
src/app/page.tsx       public website
src/app/admin/         admin panel (calls the API from the browser)
src/lib/               code for the browser: api.ts (calls /api/*), rooms.ts (types + prices)

src/app/api/           THE ROUTES. Each folder is a URL, each route.js answers it:
                         api/content/route.js            → GET  /api/content
                         api/admin/faqs/route.js         → GET, POST   /api/admin/faqs
                         api/admin/faqs/[id]/route.js    → PUT, DELETE /api/admin/faqs/:id

src/server/            THE LOGIC behind the routes (same layout as the Express backend)
  controllers/           One file per feature. Gets plain values, does the work, returns the answer
  services/              Logic shared by several controllers (bookings, content, users)
  config/                env.js (settings from next.config.ts), db.js (opens the SQLite file), schema.js (the tables)
  utils/                 Small helpers: ApiError, errorResponse, requireAdmin, request, auth, dates, prices
  data/                  Starter content + seed.js (fills an empty database)
```

### How a request flows

Example: the admin changes a FAQ → `PUT /api/admin/faqs/123`

1. **src/app/api/admin/faqs/[id]/route.js** — the `PUT` function runs. It checks the login
   (`requireAdmin`), reads the id from the URL and the JSON body, then calls `updateFaq(id, body)`.
2. **src/server/controllers/faqController.js** — `updateFaq` checks the input, saves it with the
   `Faq` model and returns the result.
3. Back in the route: `Response.json(result)` sends it to the browser.

If anything is wrong, the code does `throw new ApiError(400, "Friendly message")`. The route's
`catch` passes it to `errorResponse()`, which sends `{ "error": "Friendly message" }`.

### Add a new feature (recipe)

1. **Model**: `src/server/models/Offer.js` (copy `Faq.js` and change the fields)
2. **Controller**: `src/server/controllers/offerController.js` (copy `faqController.js`)
3. **Routes**: copy the folder `src/app/api/admin/faqs` to `src/app/api/admin/offers` and change the names

Double booking is prevented by a `room_nights` table with a primary key on
`(room_number, night)`: a booking claims every night of its stay, and a racing request
for the same room/night fails at the database.

The database is one file, `data/resort.db`, created with its tables and starter content on
first start (needs Node 22.13 or newer). Back it up by copying that file. It needs a host with
a permanent disk: on Vercel the file lives in a temp folder and is wiped regularly.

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
| POST | `/api/auth/register` | `{ name, email, password, code }` → creates an admin account and signs in. `code` is `ADMIN_PASSWORD` from `next.config.ts`. |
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
| GET / POST | `/users` | admin users; add one with `{ name, email, password }` |
| PUT / DELETE | `/users/:id` | empty `password` keeps the current one; you can't delete yourself |

Booking statuses: `Pending → Confirmed → Checked-in → Checked-out`, or `Cancelled` / `No-show`
(which free the room). Payment status is derived: `Unpaid` / `Partial` / `Paid`.

## Not done yet

- Real payment gateway (SSLCommerz / bKash) — online payment is simulated and confirms instantly
- Email/SMS confirmations
- Staff roles (every admin account has the same rights)
- Housekeeping, extra charges (food, tours) and invoices from the plan's Phase 1
