// ---------------------------------------------------------------------------
// The database tables (PostgreSQL).
//
// config/db.js runs every statement below when the app starts. "IF NOT EXISTS"
// means: create it the first time, do nothing after that.
//
// Dates of a stay are saved as text "YYYY-MM-DD" (they sort and compare correctly).
// ---------------------------------------------------------------------------

export const CREATE_TABLES = [
  // Only ONE settings row exists. Its id is always 'site'.
  //   site    – website texts & contact details (hero title, phone, address, ...)
  //   pricing – weekend / peak season rules, deposit %, season months
  `CREATE TABLE IF NOT EXISTS settings (
     id         text PRIMARY KEY,
     site       jsonb NOT NULL,
     pricing    jsonb NOT NULL,
     updated_at timestamptz NOT NULL DEFAULT now()
   )`,

  // A kind of room, e.g. "Deluxe Ocean View".
  // room_numbers are the real rooms of this type, e.g. {201,202}.
  `CREATE TABLE IF NOT EXISTS room_types (
     slug         text PRIMARY KEY,
     name         text NOT NULL,
     tagline      text NOT NULL DEFAULT '',
     description  text NOT NULL DEFAULT '',
     base_price   integer NOT NULL CHECK (base_price >= 1),
     capacity     integer NOT NULL CHECK (capacity BETWEEN 1 AND 20),
     size         text NOT NULL DEFAULT '',
     "view"       text NOT NULL DEFAULT '',
     amenities    text[] NOT NULL DEFAULT '{}',
     room_numbers text[] NOT NULL DEFAULT '{}',
     photo        text NOT NULL DEFAULT '',
     photo2       text NOT NULL DEFAULT '',
     sort_order   integer NOT NULL DEFAULT 0,
     created_at   timestamptz NOT NULL DEFAULT now()
   )`,

  // An activity shown on the website, e.g. "Reef snorkelling".
  `CREATE TABLE IF NOT EXISTS experiences (
     id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
     title      text NOT NULL,
     "text"     text NOT NULL DEFAULT '',
     tag        text NOT NULL DEFAULT '',
     photo      text NOT NULL DEFAULT '',
     sort_order integer NOT NULL DEFAULT 0,
     created_at timestamptz NOT NULL DEFAULT now()
   )`,

  // A question & answer shown on the website.
  `CREATE TABLE IF NOT EXISTS faqs (
     id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
     q          text NOT NULL,
     a          text NOT NULL,
     sort_order integer NOT NULL DEFAULT 0,
     created_at timestamptz NOT NULL DEFAULT now()
   )`,

  // A staff member who can sign in to the admin panel.
  // email is UNIQUE: the database refuses a second account with the same email.
  // password_hash is never the real password, only its scrypt hash (see utils/auth.js).
  `CREATE TABLE IF NOT EXISTS users (
     id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
     name          text NOT NULL,
     email         text NOT NULL UNIQUE,
     password_hash text NOT NULL,
     created_at    timestamptz NOT NULL DEFAULT now()
   )`,

  // A booking. `code` ("NCR-XXXXX") is what the guest sees.
  // `payments` is a JSON list: [{ amount, method, note, at }, ...]
  `CREATE TABLE IF NOT EXISTS bookings (
     id             uuid PRIMARY KEY,
     code           text NOT NULL UNIQUE,
     room_type_slug text NOT NULL,
     room_number    text NOT NULL,
     check_in       text NOT NULL,
     check_out      text NOT NULL,
     guests         integer NOT NULL CHECK (guests >= 1),
     guest_name     text NOT NULL,
     guest_phone    text NOT NULL,
     guest_email    text NOT NULL DEFAULT '',
     guest_requests text NOT NULL DEFAULT '',
     total          integer NOT NULL,
     paid           integer NOT NULL DEFAULT 0,
     pay_method     text NOT NULL,
     payments       jsonb NOT NULL DEFAULT '[]',
     status         text NOT NULL DEFAULT 'Pending',
     payment_status text NOT NULL DEFAULT 'Unpaid',
     source         text NOT NULL DEFAULT 'website',
     notes          text NOT NULL DEFAULT '',
     created_at     timestamptz NOT NULL DEFAULT now()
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
     room_number text NOT NULL,
     night       text NOT NULL,
     booking_id  uuid NOT NULL,
     PRIMARY KEY (room_number, night)
   )`,
  `CREATE INDEX IF NOT EXISTS room_nights_booking ON room_nights (booking_id)`,
  `CREATE INDEX IF NOT EXISTS room_nights_night   ON room_nights (night)`,
];
