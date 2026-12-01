"use client";

import { useEffect, useState } from "react";
import { useBooking } from "./BookingProvider";

const LINKS = [
  { href: "#about", label: "About" },
  { href: "#stay", label: "Rooms & Cottages" },
  { href: "#experiences", label: "Experiences" },
  { href: "#island", label: "The Island" },
  { href: "#journey", label: "Getting Here" },
  { href: "#gallery", label: "Gallery" },
  { href: "#faq", label: "FAQ" },
  { href: "#my-booking", label: "My Booking" },
];

/** Text logo: resort name in spaced serif capitals with the location underneath. */
export const Logo = ({ className = "" }: { className?: string }) => {
  return (
    <a href="#top" className={`flex flex-col items-center leading-none ${className}`} aria-label="Nila Coral Resort home">
      <span className="font-display text-2xl tracking-[0.18em] md:text-[1.7rem]">NILA CORAL</span>
      <span className="mt-1 text-[0.6rem] font-medium tracking-[0.42em] uppercase opacity-80">Saint Martin&apos;s Island</span>
    </a>
  );
};

const Navbar = () => {
  const { openBooking } = useBooking();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Header turns solid after scrolling a little
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the menu with the Escape key
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-500 ${
          scrolled ? "bg-cream/95 py-3 text-sea shadow-[0_6px_24px_-12px_rgba(18,41,29,.35)] backdrop-blur" : "py-5 text-white"
        }`}
      >
        <div className="mx-auto grid max-w-[1400px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 md:px-10">
          {/* Left: menu */}
          <button onClick={() => setMenuOpen(true)} className="flex items-center gap-3 justify-self-start text-sm tracking-wide" aria-label="Open menu" aria-expanded={menuOpen}>
            <span className="flex w-6 flex-col gap-1.5">
              <span className="h-px w-full bg-current" />
              <span className="h-px w-4 bg-current" />
            </span>
            <span className="hidden sm:inline">Menu</span>
          </button>

          {/* Center: logo */}
          <Logo />

          {/* Right: my booking + book now */}
          <div className="flex items-center gap-5 justify-self-end">
            <a href="#my-booking" className="hidden text-sm tracking-wide hover:text-coral md:inline">
              My Booking
            </a>
            <button onClick={() => openBooking()} className="btn btn-coral px-6 py-2.5">
              Book Now
            </button>
          </div>
        </div>
      </header>

      {/* Slide-in menu */}
      <div className={`fixed inset-0 z-50 transition ${menuOpen ? "visible" : "invisible"}`} aria-hidden={!menuOpen}>
        <div onClick={() => setMenuOpen(false)} className={`absolute inset-0 bg-sea-dark/60 transition-opacity duration-500 ${menuOpen ? "opacity-100" : "opacity-0"}`} />
        <nav
          className={`absolute inset-y-0 left-0 flex w-full max-w-md flex-col bg-sea px-10 py-8 text-white transition-transform duration-500 ${
            menuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <button onClick={() => setMenuOpen(false)} className="flex items-center gap-3 self-start text-sm tracking-wide text-white/80 hover:text-white" aria-label="Close menu">
            <span className="text-2xl leading-none">×</span> Close
          </button>

          <ul className="mt-12 space-y-1">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a href={l.href} onClick={() => setMenuOpen(false)} className="block py-2 font-display text-3xl text-white/90 transition hover:pl-2 hover:text-coral-light">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="mt-auto pt-10">
            <p className="eyebrow text-coral-light">Plan your stay</p>
            <button
              onClick={() => {
                setMenuOpen(false);
                openBooking();
              }}
              className="btn btn-coral mt-4 w-full"
            >
              Book Your Stay
            </button>
          </div>
        </nav>
      </div>
    </>
  );
};

export default Navbar;
