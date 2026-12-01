"use client";

import { useState } from "react";
import Photo from "./Photo";
import { useBooking } from "./BookingProvider";
import { defaultStay, useToday } from "@/lib/stay";
import { monthName, type SiteSettings } from "@/lib/rooms";

const Hero = ({ site }: { site: SiteSettings }) => {
  const { openBooking, pricing } = useBooking();
  const today = useToday();
  const defaults = today ? defaultStay(today, pricing) : null;

  // null = the visitor hasn't picked a date yet, so we use the default stay
  const [pickedIn, setCheckIn] = useState<string | null>(null);
  const [pickedOut, setCheckOut] = useState<string | null>(null);
  const [guests, setGuests] = useState(2);
  const checkIn = pickedIn ?? defaults?.checkIn ?? "";
  const checkOut = pickedOut ?? defaults?.checkOut ?? "";

  return (
    <section id="top" className="relative flex min-h-[100svh] flex-col overflow-hidden bg-sea-dark text-white">
      {/* Background photo with a slow zoom */}
      <div className="absolute inset-0 animate-kenburns">
        <Photo src={site.heroPhoto} alt={site.heroCaption} priority />
      </div>
      <div className="absolute inset-0 bg-sea-dark/45" />
      <div className="absolute inset-0 bg-gradient-to-b from-sea-dark/50 via-transparent to-sea-dark/70" />

      {/* Center text */}
      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-5 pt-32 pb-10 text-center">
        <p className="rise eyebrow flex items-center gap-3 text-lagoon-light">
          <span className="h-px w-8 bg-current" /> {site.heroEyebrow} <span className="h-px w-8 bg-current" />
        </p>
        <h1 className="rise mt-6 text-5xl leading-[1.05] sm:text-6xl md:text-7xl lg:text-[5.5rem]" style={{ animationDelay: "80ms" }}>
          {site.heroTitle} <em>{site.heroAccent}</em>
        </h1>
        <p className="rise mx-auto mt-6 max-w-2xl text-lg font-light text-white/85" style={{ animationDelay: "160ms" }}>
          {site.heroSubtitle}
        </p>
        <div className="rise mt-9 flex flex-wrap justify-center gap-4" style={{ animationDelay: "240ms" }}>
          <button onClick={() => openBooking()} className="btn btn-coral min-w-48">
            Book Your Stay
          </button>
          <a href="#experiences" className="btn btn-outline-light min-w-48">
            Explore Experiences
          </a>
        </div>
      </div>

      {/* Booking bar */}
      <div className="relative z-10 mx-auto w-full max-w-5xl px-5 pb-10">
        <form
          className="rise grid bg-white text-ink shadow-2xl shadow-sea-dark/40 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_.8fr_auto]"
          style={{ animationDelay: "320ms" }}
          onSubmit={(e) => {
            e.preventDefault();
            openBooking({ checkIn, checkOut, guests });
          }}
        >
          <Field label="Check-in">
            <input type="date" value={checkIn} min={today} required onChange={(e) => setCheckIn(e.target.value)} className="w-full bg-transparent outline-none" />
          </Field>
          <Field label="Check-out">
            <input type="date" value={checkOut} min={checkIn || today} required onChange={(e) => setCheckOut(e.target.value)} className="w-full bg-transparent outline-none" />
          </Field>
          <Field label="Guests">
            <select value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="w-full bg-transparent outline-none">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? "Guest" : "Guests"}
                </option>
              ))}
            </select>
          </Field>
          <button type="submit" className="btn btn-sea rounded-none px-8 py-5 sm:col-span-2 lg:col-span-1">
            Check Availability
          </button>
        </form>
        <p className="mt-4 text-center text-xs tracking-wide text-white/70">
          Season {monthName(pricing.seasonStartMonth)} – {monthName(pricing.seasonEndMonth)} · Check-in {site.checkInTime} · Check-out {site.checkOutTime} · Breakfast included
        </p>
      </div>
    </section>
  );
};

export default Hero;

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => {
  return (
    <label className="flex flex-col gap-1 border-b border-ink/10 px-6 py-4 transition focus-within:bg-stone/60 hover:bg-stone/60 sm:border-r lg:border-b-0">
      <span className="eyebrow text-[0.6rem] text-ink/50">{label}</span>
      {children}
    </label>
  );
};
