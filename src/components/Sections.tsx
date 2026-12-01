import SectionHead, { SectionBanner } from "./SectionHead";
import Photo from "./Photo";
import { BookButton } from "./BookingProvider";
import { Logo } from "./Navbar";
import type { PhotoKey } from "@/lib/photos";
import type { Experience, Faq as FaqItem, RoomType, SiteSettings } from "@/lib/rooms";

/** Phone number → only the digits and "+" (for tel: and WhatsApp links). */
const phoneDigits = (phone: string) => phone.replace(/[^+\d]/g, "");

/* ===========================================================================
   About
   =========================================================================== */

export const Intro = ({ about, roomCount }: { about: string; roomCount: number }) => {
  const stats = [
    { value: roomCount, label: "Rooms & cottages" },
    { value: 60, label: "Steps to the sand" },
    { value: 4.9, decimals: 1, label: "Guest rating" },
  ];

  return (
    <section id="about">
      <SectionBanner
        photo="stMartinAerial"
        title="A Quiet Retreat on the Coral Island"
        text="On the west shore of Narikel Jinjira, where the coral flats appear at low tide and the sun sets straight into the Bay of Bengal."
      />

      <div className="mx-auto grid max-w-[1400px] items-center gap-10 px-5 py-20 md:px-10 md:py-28 lg:grid-cols-[1fr_1.3fr_1fr]">
        <div className="reveal relative hidden aspect-[3/4] overflow-hidden lg:block">
          <Photo name="stMartinRedBoat" sizes="25vw" />
        </div>

        <div className="reveal text-center">
          <p className="eyebrow">Our story</p>
          <h2 className="mt-4 text-4xl text-sea md:text-5xl">
            Small by design, <em>kind to the island</em>
          </h2>
          <p className="mx-auto mt-6 max-w-lg font-light leading-relaxed whitespace-pre-line text-ink/70">{about}</p>

          <dl className="mt-10 grid grid-cols-3 border-y border-ink/10 py-6">
            {stats.map((s) => (
              <div key={s.label}>
                <dd className="font-display text-4xl text-sea md:text-5xl" data-count={s.value} data-decimals={s.decimals ?? 0}>
                  {s.value}
                </dd>
                <dt className="mt-1 text-xs tracking-wide text-ink/55">{s.label}</dt>
              </div>
            ))}
          </dl>

          <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-ink/70">
            {["Solar power & rainwater", "Turtle-safe beach lighting", "Island staff & fishermen"].map((p) => (
              <li key={p} className="flex items-center gap-2">
                <span className="text-lagoon">✦</span> {p}
              </li>
            ))}
          </ul>
        </div>

        <div className="reveal relative aspect-[4/3] overflow-hidden lg:aspect-[3/4]" style={{ transitionDelay: "150ms" }}>
          <Photo name="stMartinBoats" sizes="(min-width: 1024px) 25vw, 100vw" />
        </div>
      </div>
    </section>
  );
};

/* ===========================================================================
   Experiences
   =========================================================================== */

const EXPERIENCE_POINTS = [
  "Guided by islanders who grew up on these beaches",
  "Planned around the tides — we tell you the best times each day",
  "Small groups, no coral touching, nothing taken from the reef",
];

export const Experiences = ({ items }: { items: Experience[] }) => {
  return (
    <section id="experiences">
      <SectionBanner
        photo="stMartinBoats"
        title="Curated Experiences"
        text="Snorkelling over the coral flats, a low-tide walk to Chhera Dwip, and fish grilled on the sand the same evening it was caught."
      />

      {/* Intro row */}
      <div className="mx-auto grid max-w-[1400px] items-center gap-12 px-5 py-20 md:px-10 md:py-28 lg:grid-cols-2">
        <div className="reveal relative grid grid-cols-2 gap-4">
          <div className="relative aspect-[3/4] overflow-hidden">
            <Photo name="snorkel" sizes="(min-width: 1024px) 25vw, 50vw" />
          </div>
          <div className="relative mt-12 aspect-[3/4] overflow-hidden">
            <Photo name="bonfire" sizes="(min-width: 1024px) 25vw, 50vw" />
          </div>
          <div className="absolute -bottom-6 left-1/2 grid h-28 w-28 -translate-x-1/2 place-items-center rounded-full bg-coral text-center text-white shadow-xl">
            <span>
              <span className="block font-display text-4xl leading-none">{items.length}</span>
              <span className="text-[0.6rem] tracking-[0.2em] uppercase">Experiences</span>
            </span>
          </div>
        </div>

        <div className="reveal">
          <p className="eyebrow">Signature activities</p>
          <h2 className="mt-4 text-4xl text-sea md:text-5xl">Days Shaped by the Tide</h2>
          <p className="mt-5 max-w-xl font-light leading-relaxed text-ink/70">
            The island is only about eight square kilometres, so everything is close: cycle the whole coast in a morning, swim before breakfast,
            and still be back on the veranda for sunset.
          </p>
          <ul className="mt-7 space-y-3">
            {EXPERIENCE_POINTS.map((p) => (
              <li key={p} className="flex items-start gap-3 text-ink/80">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-lagoon/15 text-xs text-lagoon">✓</span>
                {p}
              </li>
            ))}
          </ul>
          <BookButton className="btn btn-sea mt-9">Plan Your Days</BookButton>
        </div>
      </div>

      {/* Cards */}
      <div className="mx-auto max-w-[1400px] px-5 pb-24 md:px-10 md:pb-32">
        <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((x, i) => (
            <article key={x.id} className="reveal group" style={{ transitionDelay: `${(i % 3) * 100}ms` }}>
              <div className="relative aspect-[4/3] overflow-hidden bg-stone">
                <Photo src={x.photo} alt={x.title} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="transition duration-[1.2s] ease-out group-hover:scale-105" />
              </div>
              <p className="eyebrow mt-6">{x.tag}</p>
              <h3 className="mt-2 text-3xl text-sea">{x.title}</h3>
              <p className="mt-2 font-light text-ink/70">{x.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

/* ===========================================================================
   The island (real facts about Saint Martin's)
   =========================================================================== */

const ISLAND_FACTS = [
  ["~8 km²", "Island area"],
  ["~9 km", "South of Teknaf"],
  ["Nov – Mar", "Tourist season"],
  ["1999", "Ecologically Critical Area"],
];

export const Island = () => {
  return (
    <section id="island" className="bg-stone">
      <div className="mx-auto grid max-w-[1400px] items-center gap-14 px-5 py-24 md:px-10 md:py-32 lg:grid-cols-2">
        <div className="reveal relative aspect-[4/5] overflow-hidden">
          <Photo name="stMartinHaze" sizes="(min-width: 1024px) 50vw, 100vw" />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-sea-dark/85 to-transparent p-8 pt-24 text-white">
            <p className="eyebrow text-lagoon-light">20.62° N · 92.32° E</p>
            <p className="mt-2 font-display text-2xl">The Bay of Bengal, off the southern tip of Bangladesh</p>
          </div>
        </div>

        <div>
          <SectionHead eyebrow="The island" title={<>Narikel Jinjira, <em>“Coconut Island”</em></>} />
          <div className="reveal mt-6 space-y-4 font-light leading-relaxed text-ink/75">
            <p>
              Saint Martin&apos;s is Bangladesh&apos;s only coral island: a low strip of sand, rock and coconut palms about nine kilometres off the
              southern tip of the Teknaf peninsula. Several thousand islanders live here, mostly from fishing and, in winter, tourism.
            </p>
            <p>
              At low tide the coral flats appear along the west shore, and the tiny islet of Chhera Dwip can be reached at the southern end.
              Olive ridley and green turtles still come ashore to nest on the quieter beaches between November and March.
            </p>
          </div>

          <dl className="reveal mt-10 grid grid-cols-2 border-t border-l border-ink/15">
            {ISLAND_FACTS.map(([value, label]) => (
              <div key={label} className="border-r border-b border-ink/15 p-5">
                <dd className="font-display text-3xl text-sea">{value}</dd>
                <dt className="mt-1 text-sm text-ink/60">{label}</dt>
              </div>
            ))}
          </dl>

          <p className="reveal mt-6 border-l-2 border-coral pl-4 text-sm text-ink/70">
            The island and its waters are a protected area. Please don&apos;t collect coral or shells, keep plastic off the beach, keep lights low near the
            shore at night, and follow the visitor rules set each season by the government.
          </p>
        </div>
      </div>
    </section>
  );
};

/* ===========================================================================
   Getting here
   =========================================================================== */

const STEPS = [
  { title: "Dhaka → Cox's Bazar", text: "About an hour by air, or an overnight bus or train." },
  { title: "Ship to the island", text: "In season, tourist ships run from Cox's Bazar (around 6–7 hours). When the Teknaf route is open the crossing takes about 2–3 hours." },
  { title: "Island jetty", text: "Ships arrive at the jetty on the north-east side. There are no cars on the island — just vans, rickshaws and small auto-rickshaws." },
  { title: "Welcome to Nila Coral", text: "Our team meets you at the jetty and brings you and your bags to the West Beach, about 15 minutes away." },
];

export const Journey = () => {
  return (
    <section id="journey" className="relative overflow-hidden bg-sea py-24 text-white md:py-32">
      <div className="absolute inset-0 opacity-25">
        <Photo name="stMartinShip" />
      </div>
      <div className="absolute inset-0 bg-gradient-to-r from-sea via-sea/90 to-sea/60" />

      <div className="relative mx-auto max-w-[1400px] px-5 md:px-10">
        <SectionHead light eyebrow="Getting here" title={<>The journey is <em>half the story</em></>} />

        <ol className="relative mt-16 grid gap-10 md:grid-cols-4">
          <div className="absolute inset-x-0 top-7 hidden border-t border-dashed border-white/25 md:block" />
          {STEPS.map((s, i) => (
            <li key={s.title} className="reveal relative" style={{ transitionDelay: `${i * 120}ms` }}>
              <span className="relative grid h-14 w-14 place-items-center rounded-full border border-lagoon-light bg-sea font-display text-xl text-lagoon-light">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-6 text-2xl">{s.title}</h3>
              <p className="mt-2 font-light text-white/70">{s.text}</p>
            </li>
          ))}
        </ol>

        <p className="reveal mt-14 max-w-3xl text-sm text-white/60">
          Ship schedules, travel passes and visitor limits change from season to season and are set by the authorities. We&apos;ll send the current rules
          and ship options with your booking confirmation.
        </p>
      </div>
    </section>
  );
};

/* ===========================================================================
   Gallery
   =========================================================================== */

const GALLERY: { photo: PhotoKey; className: string }[] = [
  { photo: "hero", className: "md:col-span-2 md:row-span-2" },
  { photo: "stMartinRedBoat", className: "" },
  { photo: "palmSunset", className: "" },
  { photo: "stMartinAerial", className: "" },
  { photo: "stMartinBeach", className: "" },
  { photo: "stMartinShip", className: "md:col-span-2" },
  { photo: "stMartinBoats", className: "md:col-span-2" },
];

export const Gallery = () => {
  return (
    <section id="gallery" className="mx-auto max-w-[1400px] px-5 py-24 md:px-10 md:py-32">
      <SectionHead center eyebrow="Gallery" title="Moments from the Island" />
      <div className="mt-14 grid auto-rows-[200px] grid-cols-2 gap-3 md:auto-rows-[260px] md:grid-cols-4">
        {GALLERY.map((g, i) => (
          <div key={g.photo} className={`reveal group relative overflow-hidden ${g.className}`} style={{ transitionDelay: `${(i % 4) * 80}ms` }}>
            <Photo name={g.photo} sizes="(min-width: 768px) 50vw, 50vw" className="transition duration-[1.2s] ease-out group-hover:scale-105" />
          </div>
        ))}
      </div>
    </section>
  );
};

/* ===========================================================================
   FAQ
   =========================================================================== */

export const Faq = ({ faqs }: { faqs: FaqItem[] }) => {
  return (
    <section id="faq" className="mx-auto grid max-w-[1400px] gap-12 px-5 py-24 md:px-10 md:py-32 lg:grid-cols-[1fr_1.4fr]">
      <SectionHead
        eyebrow="Good to know"
        title={<>Questions, <em>answered</em></>}
        text="Anything else? Call or WhatsApp the front desk — we usually reply within the hour."
      />
      <div className="divide-y divide-ink/10 border-y border-ink/10">
        {faqs.map(({ q, a }) => (
          <details key={q} className="reveal group py-2">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-display text-2xl text-sea">
              {q}
              <span className="grid h-8 w-8 shrink-0 place-items-center border border-ink/15 text-lg transition group-open:rotate-45 group-open:border-coral group-open:bg-coral group-open:text-white">
                +
              </span>
            </summary>
            <p className="pr-12 pb-5 font-light text-ink/70">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
};

/* ===========================================================================
   Call to action
   =========================================================================== */

export const Cta = ({ site }: { site: SiteSettings }) => {
  return (
    <section className="relative overflow-hidden py-28 text-center text-white md:py-40">
      <Photo name="hero" sizes="100vw" />
      <div className="absolute inset-0 bg-sea-dark/65" />
      <div className="reveal relative mx-auto max-w-3xl px-5">
        <p className="eyebrow flex items-center justify-center gap-3 text-coral-light">
          <span className="h-px w-8 bg-current" /> Begin your island escape <span className="h-px w-8 bg-current" />
        </p>
        <h2 className="mt-5 text-5xl leading-tight md:text-7xl">Ready for Island Time?</h2>
        <p className="mx-auto mt-5 max-w-xl text-lg font-light text-white/85">
          Rooms fill up fast in December and January. Check your dates now — it only takes a minute.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <BookButton className="btn btn-coral min-w-48">Book Your Stay</BookButton>
          <a href={`tel:${phoneDigits(site.phone)}`} className="btn btn-outline-light min-w-48">
            Call {site.phone}
          </a>
        </div>
      </div>
    </section>
  );
};

/* ===========================================================================
   Footer
   =========================================================================== */

export const Footer = ({ site, rooms, experiences }: { site: SiteSettings; rooms: RoomType[]; experiences: Experience[] }) => {
  const columns = [
    { title: "Stay", links: rooms.map((r) => ({ label: r.name, href: "#stay" })) },
    { title: "Experiences", links: experiences.slice(0, 6).map((x) => ({ label: x.title, href: "#experiences" })) },
    {
      title: "The Island",
      links: [
        { label: "About Saint Martin's", href: "#island" },
        { label: "Getting here", href: "#journey" },
        { label: "Gallery", href: "#gallery" },
      ],
    },
    {
      title: "Help",
      links: [
        { label: "Questions & answers", href: "#faq" },
        { label: "Find my booking", href: "#my-booking" },
        { label: "Staff login", href: "/admin" },
      ],
    },
  ];

  return (
    <footer className="bg-sea-dark pt-20 pb-8 text-white/70">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        {/* Top: brand + contact + payments */}
        <div className="grid gap-12 border-b border-white/10 pb-14 lg:grid-cols-3">
          <div>
            <Logo className="items-start! text-white" />
            <p className="mt-6 max-w-sm text-sm leading-relaxed font-light">
              A small beachfront resort on Bangladesh&apos;s only coral island. Sea-view rooms, barefoot cottages and slow sunsets on the West Beach.
            </p>
          </div>

          <ul className="space-y-4 text-sm">
            <li>
              <span className="eyebrow block text-coral-light">Call / WhatsApp</span>
              <a className="mt-1 inline-block text-white hover:text-coral-light" href={`tel:${phoneDigits(site.phone)}`}>{site.phone}</a>
            </li>
            <li>
              <span className="eyebrow block text-coral-light">Email</span>
              <a className="mt-1 inline-block text-white hover:text-coral-light" href={`mailto:${site.email}`}>{site.email}</a>
            </li>
            <li>
              <span className="eyebrow block text-coral-light">Address</span>
              <span className="mt-1 block text-white">{site.address}</span>
            </li>
          </ul>

          <div>
            <span className="eyebrow block text-coral-light">We accept</span>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              {["bKash", "Nagad", "Visa / Mastercard", "Cash at the resort"].map((p) => (
                <span key={p} className="border border-white/20 px-3 py-1.5 text-white/85">{p}</span>
              ))}
            </div>
            <p className="mt-5 text-sm font-light">
              Check-in {site.checkInTime} · Check-out {site.checkOutTime}
            </p>
          </div>
        </div>

        {/* Link columns */}
        <div className="grid grid-cols-2 gap-10 py-14 md:grid-cols-4">
          {columns.map((col) => (
            <div key={col.title}>
              <h4 className="eyebrow text-coral-light">{col.title}</h4>
              <ul className="mt-5 space-y-2.5 text-sm">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a href={l.href} className="hover:text-white">{l.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col justify-between gap-2 border-t border-white/10 pt-6 text-xs md:flex-row">
          <p>© {site.resortName} · Demo website</p>
          <p>
            Photography:{" "}
            <a className="underline hover:text-white" href="https://unsplash.com" target="_blank" rel="noreferrer">
              Unsplash
            </a>{" "}
            contributors
          </p>
        </div>
      </div>
    </footer>
  );
};

/* ===========================================================================
   Floating "Talk with us" button (WhatsApp)
   Only shown when the phone number in the settings looks complete.
   =========================================================================== */

export const TalkButton = ({ phone }: { phone: string }) => {
  const digits = phoneDigits(phone).replace("+", "");
  if (digits.length < 11) return null;

  return (
    <a
      href={`https://wa.me/${digits}`}
      target="_blank"
      rel="noreferrer"
      className="fixed right-5 bottom-5 z-30 flex items-center gap-2 rounded-full bg-[#25d366] px-5 py-3 text-sm font-medium text-white shadow-lg shadow-black/20 transition hover:-translate-y-0.5"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
        <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.6a1 1 0 0 1-.25 1z" />
      </svg>
      Talk with us
    </a>
  );
};
