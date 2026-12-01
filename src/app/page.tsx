import { Suspense } from "react";
import BookingProvider from "@/components/BookingProvider";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Rooms from "@/components/Rooms";
import Reviews from "@/components/Reviews";
import BookingLookup from "@/components/BookingLookup";
import RevealObserver from "@/components/RevealObserver";
import { Cta, Experiences, Faq, Footer, Gallery, Intro, Island, Journey, TalkButton } from "@/components/Sections";
import { getPublicContent } from "@/lib/content";

// Server-rendered for speed & SEO. The content comes from the Express backend (GET /api/content).
// It is fetched fresh on every request, so admin changes appear straight away.
// Booking, availability and lookup on this page call /api/* from the browser (forwarded to Express).
const Home = () => {
  return (
    <Suspense fallback={<div className="min-h-screen bg-sea-dark" aria-busy="true" />}>
      <HomeContent />
    </Suspense>
  );
};

export default Home;

const HomeContent = async () => {
  const { site, pricing, rooms, experiences, faqs } = await getPublicContent();
  const roomCount = rooms.reduce((n, t) => n + t.roomNumbers.length, 0);

  return (
    <BookingProvider rooms={rooms} pricing={pricing}>
      <Navbar />
      <main>
        <Hero site={site} />
        <Intro about={site.aboutText} roomCount={roomCount} />
        <Rooms rooms={rooms} pricing={pricing} />
        <Experiences items={experiences} />
        <Island />
        <Journey />
        <Gallery />
        <Reviews />
        <Faq faqs={faqs} />
        <BookingLookup />
        <Cta site={site} />
      </main>
      <Footer site={site} rooms={rooms} experiences={experiences} />
      <TalkButton phone={site.phone} />
      <RevealObserver />
    </BookingProvider>
  );
};
