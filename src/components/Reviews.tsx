"use client";

import { useEffect, useState } from "react";

// Sample guest notes for the demo. Replace with real reviews when you have them.
const REVIEWS = [
  {
    quote: "We booked the beach cottage for two nights and stayed four. Breakfast on the veranda with the tide coming in, and not a single car horn all week.",
    name: "Tasnim & Arif",
    from: "Dhaka",
  },
  {
    quote: "The team met us at the jetty, booked our Chhera Dwip trip and the seafood dinner on the sand was the best meal of the whole holiday.",
    name: "The Rafiq family",
    from: "Chattogram",
  },
  {
    quote: "Quiet, clean and they really care about the island — no plastic on the beach, lights off for the turtles. The stargazing night was the highlight.",
    name: "Nadia S.",
    from: "Sylhet",
  },
  {
    quote: "Simple rooms done well. Power cuts are part of island life, but the solar backup kept the fans running. We'll be back next winter.",
    name: "Imran H.",
    from: "Khulna",
  },
];

const SLIDE_MS = 7000;

const Reviews = () => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  // Move to the next review every few seconds (unless the visitor is hovering)
  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % REVIEWS.length), SLIDE_MS);
    return () => clearInterval(timer);
  }, [paused]);

  const review = REVIEWS[index];

  return (
    <section className="bg-white py-24 md:py-32" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="mx-auto max-w-3xl px-5 text-center">
        <p className="eyebrow reveal">Testimonials</p>
        <h2 className="reveal mt-4 text-4xl text-sea md:text-5xl">What Our Guests Say</h2>

        <figure key={index} className="rise mt-12" aria-live="polite">
          <p className="tracking-[0.3em] text-coral" aria-label="5 out of 5 stars">★★★★★</p>
          <blockquote className="mt-6 font-display text-2xl leading-snug text-ink/85 italic md:text-3xl">“{review.quote}”</blockquote>
          <figcaption className="mt-8 flex items-center justify-center gap-3 text-sm">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-stone font-display text-lg text-sea">{review.name.replace("The ", "")[0]}</span>
            <span className="text-left">
              <strong className="block font-medium text-sea">{review.name}</strong>
              <span className="text-ink/55">{review.from}</span>
            </span>
          </figcaption>
        </figure>

        {/* Dots */}
        <div className="mt-10 flex justify-center gap-2">
          {REVIEWS.map((r, i) => (
            <button
              key={r.name}
              onClick={() => setIndex(i)}
              aria-label={`Show review ${i + 1}`}
              className={`h-1.5 rounded-full transition-all ${i === index ? "w-8 bg-coral" : "w-1.5 bg-ink/20 hover:bg-ink/40"}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default Reviews;
