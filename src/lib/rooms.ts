// Shared types + pure helpers used by the website and admin panel.
// The real data lives in a JSON file (data/db.json) and comes from the API in this app (src/server).
// NOTE: the price rules below are repeated in backend/src/utils/pricing.js.
// The website uses them to show prices instantly; the backend uses them to save the real price.
// If you change a rule, change it in both places.

export type RoomType = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  basePrice: number; // BDT per night, breakfast included
  capacity: number;
  size: string;
  view: string;
  amenities: string[];
  roomNumbers: string[];
  photo: string; // Unsplash photo id, /public path, or full https URL
  photo2: string;
};

export type Pricing = {
  weekendPct: number; // Fri & Sat uplift
  peakPct: number; // peak-date uplift (overrides weekend)
  peakStart: string; // "MM-DD"
  peakEnd: string; // "MM-DD" (may wrap past new year)
  depositPct: number; // advance for online payment
  seasonStartMonth: number; // 1-12
  seasonEndMonth: number; // 1-12 (may wrap past new year)
};

export type Experience = { id: string; title: string; text: string; tag: string; photo: string };
export type Faq = { q: string; a: string };

export type SiteSettings = {
  resortName: string;
  heroEyebrow: string;
  heroTitle: string;
  heroAccent: string;
  heroSubtitle: string;
  heroPhoto: string;
  heroCaption: string;
  aboutText: string;
  checkInTime: string;
  checkOutTime: string;
  phone: string;
  email: string;
  address: string;
};

export type SiteContent = {
  site: SiteSettings;
  pricing: Pricing;
  rooms: RoomType[];
  experiences: Experience[];
  faqs: Faq[];
};

export type BookingStatus = "Pending" | "Confirmed" | "Checked-in" | "Checked-out" | "Cancelled" | "No-show";
export type PaymentStatus = "Unpaid" | "Partial" | "Paid";
export type PayMethod = "resort" | "bkash" | "nagad" | "card" | "cash";

export const BOOKING_STATUSES: BookingStatus[] = ["Pending", "Confirmed", "Checked-in", "Checked-out", "Cancelled", "No-show"];

export type Booking = {
  id: string;
  roomTypeId: string;
  roomNumber: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  guest: { name: string; phone: string; email: string; requests: string };
  total: number;
  paid: number;
  payMethod: PayMethod;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  source: "website" | "walk-in";
  createdAt: string;
  notes?: string;
};

/** What the public "find my booking" lookup is allowed to see. */
export type PublicBooking = Pick<Booking, "id" | "roomTypeId" | "roomNumber" | "checkIn" | "checkOut" | "guests" | "total" | "paid" | "status" | "paymentStatus"> & {
  guestName: string;
};

// ---------- dates ("YYYY-MM-DD", local time) ----------

export const toISO = (d: Date): string => {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const fromISO = (s: string): Date => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (s: string, n: number): string => {
  const d = fromISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
};

export const nightsBetween = (checkIn: string, checkOut: string): number => {
  return Math.round((fromISO(checkOut).getTime() - fromISO(checkIn).getTime()) / 86_400_000);
};

export const formatDate = (s: string): string => {
  return fromISO(s).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
};

export const formatShort = (s: string): string => {
  return fromISO(s).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

export const formatBDT = (n: number) => "৳" + Math.round(n).toLocaleString("en-IN");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const monthName = (m: number) => MONTHS[(m - 1 + 12) % 12];

// ---------- season & pricing ----------

/** Inclusive range check that handles wrap-around (e.g. Nov → Mar, or 12-20 → 01-05). */
const inWrappedRange = <T>(v: T, start: T, end: T) => {
  return start <= end ? v >= start && v <= end : v >= start || v <= end;
};

export const isInSeason = (date: string, p: Pricing): boolean => {
  return inWrappedRange(fromISO(date).getMonth() + 1, p.seasonStartMonth, p.seasonEndMonth);
};

const isPeak = (date: string, p: Pricing) => {
  return inWrappedRange(date.slice(5), p.peakStart, p.peakEnd);
};

const isWeekend = (date: string) => {
  const dow = fromISO(date).getDay(); // Bangladesh weekend: Fri (5) & Sat (6)
  return dow === 5 || dow === 6;
};

export const nightlyRate = (type: RoomType, date: string, p: Pricing): number => {
  if (isPeak(date, p)) return Math.round(type.basePrice * (1 + p.peakPct / 100));
  if (isWeekend(date)) return Math.round(type.basePrice * (1 + p.weekendPct / 100));
  return type.basePrice;
};

export const quote = (type: RoomType, checkIn: string, checkOut: string, p: Pricing) => {
  const nights = nightsBetween(checkIn, checkOut);
  const lines: { date: string; rate: number }[] = [];
  for (let i = 0; i < nights; i++) {
    const date = addDays(checkIn, i);
    lines.push({ date, rate: nightlyRate(type, date, p) });
  }
  const total = lines.reduce((s, l) => s + l.rate, 0);
  return { nights, lines, total, deposit: Math.round((total * p.depositPct) / 100) };
};

export const validateStay = (checkIn: string, checkOut: string, today: string, p: Pricing): string | null => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(checkIn) || !/^\d{4}-\d{2}-\d{2}$/.test(checkOut)) return "Choose your dates.";
  if (checkIn < today) return "Check-in can't be in the past.";
  const nights = nightsBetween(checkIn, checkOut);
  if (nights < 1) return "Check-out must be after check-in.";
  if (nights > 14) return "For stays longer than 14 nights, please contact us.";
  for (let i = 0; i < nights; i++) {
    if (!isInSeason(addDays(checkIn, i), p))
      return `We're open ${monthName(p.seasonStartMonth)} – ${monthName(p.seasonEndMonth)}, when ships run to the island. Please pick dates in season.`;
  }
  return null;
};

export const overlaps = (a: { checkIn: string; checkOut: string }, checkIn: string, checkOut: string) =>
  a.checkIn < checkOut && a.checkOut > checkIn;

export const isActive = (b: Booking) => b.status !== "Cancelled" && b.status !== "No-show";
