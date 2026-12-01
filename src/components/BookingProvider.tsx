"use client";

import { createContext, useCallback, useContext, useState } from "react";
import BookingModal from "./BookingModal";
import type { Pricing, RoomType } from "@/lib/rooms";

export type StayRequest = {
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  roomTypeId?: string;
};

type Ctx = { openBooking: (req?: StayRequest) => void; rooms: RoomType[]; pricing: Pricing };

const BookingContext = createContext<Ctx | null>(null);

export const useBooking = () => {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error("useBooking must be used inside <BookingProvider>");
  return ctx;
};

const BookingProvider = ({
  rooms,
  pricing,
  children,
}: {
  rooms: RoomType[];
  pricing: Pricing;
  children: React.ReactNode;
}) => {
  const [request, setRequest] = useState<StayRequest | null>(null);
  const [key, setKey] = useState(0);

  const openBooking = useCallback((req: StayRequest = {}) => {
    setRequest(req);
    setKey((k) => k + 1); // remount so each open starts fresh
  }, []);

  return (
    <BookingContext.Provider value={{ openBooking, rooms, pricing }}>
      {children}
      {request && <BookingModal key={key} initial={request} onClose={() => setRequest(null)} />}
    </BookingContext.Provider>
  );
};

export default BookingProvider;

export const BookButton = ({ children, className = "", request }: { children: React.ReactNode; className?: string; request?: StayRequest }) => {
  const { openBooking } = useBooking();
  return (
    <button type="button" onClick={() => openBooking(request)} className={className}>
      {children}
    </button>
  );
};
