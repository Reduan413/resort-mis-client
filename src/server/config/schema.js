// ---------------------------------------------------------------------------
// The database tables (SQLite).
//
// config/db.js runs every statement below when the app starts. "IF NOT EXISTS"
// means: create it the first time, do nothing after that.
//
// SQLite keeps things simple, so:
//   - dates of a stay are text "YYYY-MM-DD" (they sort and compare correctly)
//   - created_at is text like "2026-12-01T10:30:00.000Z"
//   - lists and objects (amenities, room_numbers, payments, site, pricing) are
//     saved as JSON text. config/db.js turns them back into real lists/objects
//     when reading, and into JSON text when saving.
//   - ids are random UUID texts made in our code (crypto.randomUUID()).
// ---------------------------------------------------------------------------

// The current time, e.g. "2026-12-01T10:30:00.000Z"
const NOW = `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`;

export const CREATE_TABLES = [
  // Only ONE settings row exists. Its id is always 'site'.
  //   site    – website texts & contact details (hero title, phone, address, ...)
  //   pricing – weekend / peak season rules, deposit %, season months
  `CREATE TABLE IF NOT EXISTS settings (
     id         TEXT PRIMARY KEY,
     site       TEXT NOT NULL,
     pricing    TEXT NOT NULL,
     updated_at TEXT NOT NULL DEFAULT ${NOW}
   )`,

  // A kind of room, e.g. "Deluxe Ocean View".
  // room_numbers are the real rooms of this type, e.g. ["201","202"].
  `CREATE TABLE IF NOT EXISTS room_types (
     slug         TEXT PRIMARY KEY,
     name         TEXT NOT NULL,
     tagline      TEXT NOT NULL DEFAULT '',
     description  TEXT NOT NULL DEFAULT '',
     base_price   INTEGER NOT NULL CHECK (base_price >= 1),
     capacity     INTEGER NOT NULL CHECK (capacity BETWEEN 1 AND 20),
     size         TEXT NOT NULL DEFAULT '',
     "view"       TEXT NOT NULL DEFAULT '',
     amenities    TEXT NOT NULL DEFAULT '[]',
     room_numbers TEXT NOT NULL DEFAULT '[]',
     photo        TEXT NOT NULL DEFAULT '',
     photo2       TEXT NOT NULL DEFAULT '',
     sort_order   INTEGER NOT NULL DEFAULT 0,
     created_at   TEXT NOT NULL DEFAULT ${NOW}
   )`,

  // An activity shown on the website, e.g. "Reef snorkelling".
  `CREATE TABLE IF NOT EXISTS experiences (
     id         TEXT PRIMARY KEY,
     title      TEXT NOT NULL,
     "text"     TEXT NOT NULL DEFAULT '',
     tag        TEXT NOT NULL DEFAULT '',
     photo      TEXT NOT NULL DEFAULT '',
     sort_order INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL DEFAULT ${NOW}
   )`,

  // A question & answer shown on the website.
  `CREATE TABLE IF NOT EXISTS faqs (
     id         TEXT PRIMARY KEY,
     q          TEXT NOT NULL,
     a          TEXT NOT NULL,
     sort_order INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL DEFAULT ${NOW}
   )`,

  // A staff member who can sign in to the admin panel.
  // email is UNIQUE: the database refuses a second account with the same email.
  // password_hash is never the real password, only its scrypt hash (see utils/auth.js).
  `CREATE TABLE IF NOT EXISTS users (
     id            TEXT PRIMARY KEY,
     name          TEXT NOT NULL,
     email         TEXT NOT NULL UNIQUE,
     password_hash TEXT NOT NULL,
     created_at    TEXT NOT NULL DEFAULT ${NOW}
   )`,

  // A booking. `code` ("NCR-XXXXX") is what the guest sees.
  // `payments` is a JSON list: [{ amount, method, note, at }, ...]
  `CREATE TABLE IF NOT EXISTS bookings (
     id             TEXT PRIMARY KEY,
     code           TEXT NOT NULL UNIQUE,
     room_type_slug TEXT NOT NULL,
     room_number    TEXT NOT NULL,
     check_in       TEXT NOT NULL,
     check_out      TEXT NOT NULL,
     guests         INTEGER NOT NULL CHECK (guests >= 1),
     guest_name     TEXT NOT NULL,
     guest_phone    TEXT NOT NULL,
     guest_email    TEXT NOT NULL DEFAULT '',
     guest_requests TEXT NOT NULL DEFAULT '',
     total          INTEGER NOT NULL,
     paid           INTEGER NOT NULL DEFAULT 0,
     pay_method     TEXT NOT NULL,
     payments       TEXT NOT NULL DEFAULT '[]',
     status         TEXT NOT NULL DEFAULT 'Pending',
     payment_status TEXT NOT NULL DEFAULT 'Unpaid',
     source         TEXT NOT NULL DEFAULT 'website',
     notes          TEXT NOT NULL DEFAULT '',
     created_at     TEXT NOT NULL DEFAULT ${NOW}
   )`,
  `CREATE INDEX IF NOT EXISTS bookings_check_in  ON bookings (check_in)`,
  `CREATE INDEX IF NOT EXISTS bookings_check_out ON bookings (check_out)`,
  `CREATE INDEX IF NOT EXISTS bookings_status    ON bookings (status)`,

  // Room night: this is how we prevent double booking.
  //
  // When a room is booked, we save one row per night:
  //   room 101 from Dec 1 to Dec 3  →  (101, Dec 1) and (101, Dec 2)
  //
  // The PRIMARY KEY on (room_number, night) means the database refuses a second
  // (101, Dec 1). So even if two guests click "Book" at the exact same moment,
  // only one of them can get the room.
  `CREATE TABLE IF NOT EXISTS room_nights (
     room_number TEXT NOT NULL,
     night       TEXT NOT NULL,
     booking_id  TEXT NOT NULL,
     PRIMARY KEY (room_number, night)
   )`,
  `CREATE INDEX IF NOT EXISTS room_nights_booking ON room_nights (booking_id)`,
  `CREATE INDEX IF NOT EXISTS room_nights_night   ON room_nights (night)`,
];
