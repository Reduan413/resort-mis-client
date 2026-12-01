"use client";

import { useState, useTransition } from "react";
import { lookupBooking } from "@/lib/api";
import { PublicBooking, formatBDT, formatDate } from "@/lib/rooms";
import { useBooking } from "./BookingProvider";
import Photo from "./Photo";
import StatusBadge from "./StatusBadge";

const HELP = [
  { title: "Your booking ID", text: "It starts with NCR- and is shown on your confirmation screen and message." },
  { title: "Same mobile number", text: "Use the number you gave when booking, with or without +88." },
  { title: "Need a change?", text: "Call or WhatsApp the front desk to move dates, add a guest or cancel." },
];

const BookingLookup = () => {
  const { rooms, openBooking } = useBooking();
  const [id, setId] = useState("");
  const [phone, setPhone] = useState("");
  // null = not searched yet, "none" = nothing found
  const [result, setResult] = useState<PublicBooking | null | "none">(null);
  const [pending, startTransition] = useTransition();

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      try {
        setResult(await lookupBooking(id, phone));
      } catch {
        setResult("none");
      }
    });
  };

  return (
    <section id="my-booking" className="bg-stone py-20 md:py-28">
      <div className="reveal mx-auto grid max-w-[1400px] overflow-hidden bg-white shadow-2xl shadow-sea/10 lg:grid-cols-2">
        {/* Left: photo + help */}
        <div className="relative overflow-hidden px-8 py-12 text-white md:px-14 md:py-16">
          <Photo name="stMartinRedBoat" sizes="(min-width: 1024px) 50vw, 100vw" />
          <div className="absolute inset-0 bg-gradient-to-br from-sea-dark/95 via-sea/85 to-sea/60" />

          <div className="relative">
            <p className="eyebrow flex items-center gap-3 text-lagoon-light">
              <span className="h-px w-8 bg-current" /> Manage your stay
            </p>
            <h2 className="mt-4 text-4xl md:text-5xl">
              Find <em>my booking</em>
            </h2>
            <p className="mt-4 max-w-md font-light text-white/80">
              Check your room, dates and payment at any time — before you board the ship or once you&apos;re on the island.
            </p>

            <ul className="mt-10 space-y-6">
              {HELP.map((h, i) => (
                <li key={h.title} className="flex gap-4">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-lagoon-light/60 font-display text-lg text-lagoon-light">
                    {i + 1}
                  </span>
                  <span>
                    <strong className="block font-medium">{h.title}</strong>
                    <span className="text-sm font-light text-white/70">{h.text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right: form + result */}
        <div className="px-8 py-12 md:px-14 md:py-16">
          <form onSubmit={search} className="space-y-5">
            <label className="block">
              <span className="eyebrow text-ink/55">Booking ID</span>
              <input
                required
                value={id}
                onChange={(e) => setId(e.target.value)}
                placeholder="NCR-XXXXX"
                className="mt-2 w-full border border-ink/15 bg-cream px-4 py-3.5 font-mono tracking-wider uppercase outline-none focus:border-lagoon focus:ring-4 focus:ring-lagoon/15"
              />
            </label>
            <label className="block">
              <span className="eyebrow text-ink/55">Mobile number</span>
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="mt-2 w-full border border-ink/15 bg-cream px-4 py-3.5 outline-none focus:border-lagoon focus:ring-4 focus:ring-lagoon/15"
              />
            </label>
            <button disabled={pending} className="btn btn-sea w-full py-4 disabled:opacity-60">
              {pending ? "Searching…" : "Find My Booking"}
            </button>
          </form>

          <div className="mt-8" aria-live="polite">
            {/* Not searched yet */}
            {result === null && (
              <div className="border border-dashed border-ink/20 p-6 text-center">
                <p className="font-display text-2xl text-sea">Your booking will appear here</p>
                <p className="mt-1 text-sm text-ink/55">
                  Don&apos;t have one yet?{" "}
                  <button type="button" onClick={() => openBooking()} className="font-medium text-coral-dark underline underline-offset-4 hover:text-coral">
                    Book a room
                  </button>
                </p>
              </div>
            )}

            {/* Nothing found */}
            {result === "none" && (
              <div className="border-l-4 border-coral bg-coral/10 p-5 text-sm">
                <strong className="block text-coral-dark">No booking found</strong>
                <span className="text-ink/70">Check the booking ID and use the same mobile number you booked with.</span>
              </div>
            )}

            {/* Found */}
            {result && result !== "none" && (
              <div className="border border-ink/10">
                <div className="flex items-center justify-between gap-3 bg-sea px-5 py-4 text-white">
                  <span className="font-mono text-lg tracking-wider">{result.id}</span>
                  <StatusBadge status={result.status} />
                </div>
                <dl className="grid gap-x-6 gap-y-4 p-5 text-sm sm:grid-cols-2">
                  <Row label="Guest" value={result.guestName} />
                  <Row label="Room" value={`${rooms.find((t) => t.id === result.roomTypeId)?.name ?? "Room"} · #${result.roomNumber}`} />
                  <Row label="Check-in" value={formatDate(result.checkIn)} />
                  <Row label="Check-out" value={formatDate(result.checkOut)} />
                  <Row label="Total" value={formatBDT(result.total)} />
                  <Row label={`Paid · ${result.paymentStatus}`} value={formatBDT(result.paid)} />
                </dl>
                {result.total > result.paid && (
                  <p className="border-t border-ink/10 bg-stone/60 px-5 py-3 text-sm">
                    Balance due at the resort: <strong className="text-sea">{formatBDT(result.total - result.paid)}</strong>
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default BookingLookup;

const Row = ({ label, value }: { label: string; value: string }) => {
  return (
    <div>
      <dt className="text-xs tracking-wide text-ink/50 uppercase">{label}</dt>
      <dd className="mt-0.5 font-medium text-ink">{value}</dd>
    </div>
  );
};
