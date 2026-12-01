"use client";

import { useState } from "react";
import { formatBDT, type Pricing, type RoomType } from "@/lib/rooms";
import Photo from "./Photo";
import { BookButton } from "./BookingProvider";
import { SectionBanner } from "./SectionHead";

const Rooms = ({ rooms, pricing }: { rooms: RoomType[]; pricing: Pricing }) => {
  const [activeId, setActiveId] = useState(rooms[0]?.id);
  const active = rooms.find((r) => r.id === activeId) ?? rooms[0];
  const totalRooms = rooms.reduce((n, r) => n + r.roomNumbers.length, 0);

  if (!active) return null;

  return (
    <section id="stay">
      <SectionBanner
        overlap
        photo="stMartinBeach"
        title="Comfortable Stay"
        text={`${totalRooms} rooms and cottages a short walk from the West Beach — from simple garden rooms to a two-bedroom suite with a rooftop for stargazing.`}
      />

      <div className="relative mx-auto -mt-28 max-w-[1400px] px-5 pb-24 md:-mt-40 md:px-10 md:pb-32">
        <div className="grid gap-8 lg:grid-cols-[280px_1fr] lg:gap-12">
          {/* Room list (tabs) */}
          <div className="reveal order-2 lg:order-1 lg:pt-48" role="tablist" aria-label="Room types">
            <ul className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-1 lg:overflow-visible">
              {rooms.map((r) => {
                const isActive = r.id === active.id;
                return (
                  <li key={r.id} className="shrink-0">
                    <button
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveId(r.id)}
                      className={`flex items-center gap-4 py-2 text-left font-display text-2xl transition md:text-3xl ${
                        isActive ? "text-coral" : "text-sea/80 hover:text-sea"
                      }`}
                    >
                      <span className={`h-8 w-px transition ${isActive ? "bg-coral" : "bg-transparent"}`} />
                      <span className="whitespace-nowrap">{r.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="mt-6 hidden max-w-[260px] text-sm font-light text-ink/60 lg:block">
              Prices per night in BDT, breakfast included. Fri &amp; Sat +{pricing.weekendPct}%, peak dates ({pricing.peakStart} → {pricing.peakEnd}) +{pricing.peakPct}%.
            </p>
          </div>

          {/* Photo + detail card.
              Large screens: two columns, and the card slides a little over the photo (-ml-20).
              The photo stretches to the card's height, so the card always fits inside the section. */}
          <div className="reveal relative order-1 lg:order-2 lg:grid lg:grid-cols-[minmax(0,1fr)_400px]">
            <div className="relative aspect-[4/3] overflow-hidden bg-stone shadow-xl md:aspect-[16/10] lg:aspect-auto lg:min-h-[520px]">
              <Photo key={active.id} src={active.photo} alt={active.name} sizes="(min-width: 1024px) 60vw, 100vw" className="rise" />
            </div>

            <article
              key={active.id}
              className="rise relative z-10 -mt-16 ml-4 bg-white p-7 shadow-2xl shadow-sea/10 md:ml-auto md:w-[400px] md:p-9 lg:my-12 lg:-ml-20 lg:w-auto"
            >
              <p className="eyebrow flex items-center gap-3">
                <span className="h-px w-8 bg-current" /> {active.view || "Rooms"}
              </p>
              <h3 className="mt-4 text-3xl text-sea md:text-4xl">{active.name}</h3>
              <p className="mt-2 text-sm text-ink/60">
                Up to {active.capacity} guests · {active.size} · {active.roomNumbers.length} {active.roomNumbers.length === 1 ? "room" : "rooms"}
              </p>
              <p className="mt-5 font-light leading-relaxed text-ink/75">{active.description}</p>

              <ul className="mt-5 flex flex-wrap gap-2">
                {active.amenities.map((a) => (
                  <li key={a} className="border border-ink/10 px-3 py-1 text-xs text-ink/70">
                    {a}
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex items-end justify-between border-t border-ink/10 pt-5">
                <p className="text-sm text-ink/60">
                  from <span className="block font-display text-3xl text-sea">{formatBDT(active.basePrice)}</span>
                </p>
                <span className="text-sm text-ink/50">/ night</span>
              </div>

              <div className="mt-6 flex gap-3">
                <BookButton request={{ roomTypeId: active.id }} className="btn btn-sea flex-1">
                  Book Now
                </BookButton>
                <a href="#faq" className="btn btn-outline flex-1">
                  Good to Know
                </a>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Rooms;
