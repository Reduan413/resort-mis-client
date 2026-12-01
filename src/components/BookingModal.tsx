"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { Booking, PayMethod, RoomType, formatBDT, formatDate, quote, toISO, validateStay } from "@/lib/rooms";
import { ApiRequestError, createBooking, errorMessage, getAvailability } from "@/lib/api";
import { defaultStay } from "@/lib/stay";
import { useBooking, type StayRequest } from "./BookingProvider";
import Photo from "./Photo";
import StatusBadge from "./StatusBadge";

const STEPS = ["Room", "Details", "Payment", "Confirmed"];

type Guest = { name: string; phone: string; email: string; requests: string };

const BookingModal = ({ initial, onClose }: { initial: StayRequest; onClose: () => void }) => {
  const { rooms, pricing } = useBooking();
  // The modal only mounts on the client (after a click), so reading the clock here is safe.
  const [defaults] = useState(() => defaultStay(toISO(new Date()), pricing));
  const today = defaults.today;

  const [step, setStep] = useState(0);
  const [checkIn, setCheckIn] = useState(initial.checkIn || defaults.checkIn);
  const [checkOut, setCheckOut] = useState(initial.checkOut || defaults.checkOut);
  const [guests, setGuests] = useState(initial.guests ?? 2);
  const [typeId, setTypeId] = useState<string | null>(null);
  const [guest, setGuest] = useState<Guest>({ name: "", phone: "", email: "", requests: "" });
  const [pay, setPay] = useState<PayMethod>("resort");
  const [error, setError] = useState("");
  const [booking, setBooking] = useState<Booking | null>(null);
  const [pending, startTransition] = useTransition();
  const [avail, setAvail] = useState<{ key: string; data: Record<string, number> } | null>(null);
  const [refresh, setRefresh] = useState(0);

  const stayError = validateStay(checkIn, checkOut, today, pricing);
  const availKey = `${checkIn}|${checkOut}|${refresh}`;

  // Live availability from the server whenever dates change
  useEffect(() => {
    if (stayError) return;
    let cancelled = false;
    getAvailability(checkIn, checkOut)
      .then((data) => {
        if (!cancelled) setAvail({ key: availKey, data });
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setAvail({ key: availKey, data: {} });
        setError(errorMessage(e));
      });
    return () => {
      cancelled = true;
    };
  }, [checkIn, checkOut, stayError, availKey]);

  // Lock page scroll + close on Escape
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const loadingAvail = !stayError && avail?.key !== availKey;

  const options = useMemo(() => {
    if (stayError) return [];
    return rooms
      .map((t) => ({ type: t, free: avail?.data[t.id] ?? 0, q: quote(t, checkIn, checkOut, pricing), fits: guests <= t.capacity }))
      .sort((a, b) => Number(b.type.id === initial.roomTypeId) - Number(a.type.id === initial.roomTypeId));
  }, [rooms, avail, checkIn, checkOut, guests, pricing, stayError, initial.roomTypeId]);

  const selected = rooms.find((t) => t.id === typeId) ?? null;
  const q = selected && !stayError ? quote(selected, checkIn, checkOut, pricing) : null;
  const dueNow = pay === "resort" || !q ? 0 : q.deposit;

  const confirm = () => {
    if (!selected) return;
    setError("");
    startTransition(async () => {
      try {
        const b = await createBooking({ roomTypeId: selected.id, checkIn, checkOut, guests, guest, payMethod: pay });
        setBooking(b);
        setStep(3);
      } catch (e) {
        const message = errorMessage(e);
        setError(message);
        setRefresh((r) => r + 1);
        // 409 = room taken meanwhile; other date/capacity problems also belong on step 1
        if ((e instanceof ApiRequestError && e.status === 409) || /sleeps|date|season|past|room type/i.test(message)) setStep(0);
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="booking-title">
      <div className="absolute inset-0 bg-ink/60 backdrop-blur-sm" onClick={onClose} />

      <div className="relative flex max-h-[94svh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[2rem] bg-shell shadow-2xl sm:rounded-[2rem]">
        <div className="flex items-center justify-between gap-4 border-b border-ink/10 px-6 py-4 md:px-8">
          <ol className="flex items-center gap-2 text-xs font-bold sm:gap-3 sm:text-sm">
            {STEPS.map((s, i) => (
              <li key={s} className={`flex items-center gap-2 ${i <= step ? "text-ink" : "text-ink/35"}`}>
                <span className={`grid h-6 w-6 place-items-center rounded-full text-[11px] ${i < step ? "bg-lagoon text-white" : i === step ? "bg-coral text-white" : "bg-ink/10"}`}>
                  {i < step ? "✓" : i + 1}
                </span>
                <span className="hidden sm:inline">{s}</span>
                {i < STEPS.length - 1 && <span className="hidden h-px w-5 bg-ink/15 sm:block" />}
              </li>
            ))}
          </ol>
          <button onClick={onClose} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-full text-2xl hover:bg-ink/5">
            ×
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-6 md:px-8 md:py-8">
          {step === 0 && (
            <div>
              <h3 id="booking-title" className="font-display text-3xl font-semibold">Choose your room</h3>
              <div className="mt-5 grid gap-3 rounded-2xl bg-white p-3 ring-1 ring-ink/5 sm:grid-cols-3">
                <MiniField label="Check-in">
                  <input type="date" value={checkIn} min={today} onChange={(e) => setCheckIn(e.target.value)} className="w-full bg-transparent font-semibold outline-none" />
                </MiniField>
                <MiniField label="Check-out">
                  <input type="date" value={checkOut} min={checkIn || today} onChange={(e) => setCheckOut(e.target.value)} className="w-full bg-transparent font-semibold outline-none" />
                </MiniField>
                <MiniField label="Guests">
                  <select value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="w-full bg-transparent font-semibold outline-none">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </MiniField>
              </div>

              {error && <p className="mt-4 rounded-xl bg-coral/10 p-3 text-sm font-semibold text-coral-dark">{error}</p>}
              {stayError && <p className="mt-4 rounded-xl bg-sun/30 p-3 text-sm font-semibold text-ink/80">{stayError}</p>}
              {!stayError && options[0] && (
                <p className="mt-4 text-sm text-ink/60">
                  {options[0].q.nights} {options[0].q.nights === 1 ? "night" : "nights"} · {formatDate(checkIn)} → {formatDate(checkOut)}
                </p>
              )}

              <div className={`mt-4 space-y-3 transition-opacity ${loadingAvail ? "opacity-50" : ""}`} aria-busy={loadingAvail}>
                {options.map(({ type, free, q, fits }) => {
                  const disabled = loadingAvail || free === 0 || !fits;
                  return (
                    <div key={type.id} className={`flex flex-col gap-4 rounded-2xl bg-white p-3 ring-1 transition sm:flex-row sm:items-center ${disabled ? "ring-ink/5" : "ring-ink/10 hover:ring-coral/50"}`}>
                      <div className={`relative h-36 w-full shrink-0 overflow-hidden rounded-xl sm:h-28 sm:w-40 ${!loadingAvail && (free === 0 || !fits) ? "grayscale" : ""}`}>
                        <Photo src={type.photo} alt={type.name} sizes="160px" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-display text-xl font-semibold">{type.name}</h4>
                        <p className="text-sm text-ink/60">Up to {type.capacity} guests · {type.view}</p>
                        <p className={`mt-1 text-sm font-bold ${loadingAvail ? "text-ink/40" : free === 0 || !fits ? "text-coral-dark" : free <= 1 ? "text-coral" : "text-lagoon"}`}>
                          {loadingAvail ? "Checking availability…" : !fits ? `Too small for ${guests} guests` : free === 0 ? "Sold out for these dates" : free === 1 ? "Only 1 left!" : `${free} available`}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                        <div className="sm:text-right">
                          <p className="font-display text-2xl font-semibold">{formatBDT(q.total)}</p>
                          <p className="text-xs text-ink/50">total · {formatBDT(q.total / q.nights)}/night avg</p>
                        </div>
                        <button
                          disabled={disabled}
                          onClick={() => {
                            setTypeId(type.id);
                            setError("");
                            setStep(1);
                          }}
                          className="rounded-full bg-coral px-5 py-2.5 text-sm font-bold text-white transition hover:bg-coral-dark disabled:cursor-not-allowed disabled:bg-ink/20"
                        >
                          Select
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {step === 1 && selected && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setStep(2);
              }}
            >
              <h3 className="font-display text-3xl font-semibold">Your details</h3>
              <p className="mt-1 text-ink/60">{selected.name} · {formatDate(checkIn)} → {formatDate(checkOut)}</p>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <Input label="Full name" required minLength={2} value={guest.name} onChange={(v) => setGuest({ ...guest, name: v })} placeholder="As on your NID / passport" />
                <Input label="Mobile number" required type="tel" pattern="^(\+?88)?01[3-9]\d{8}$" title="Bangladeshi mobile number, e.g. 01712345678" value={guest.phone} onChange={(v) => setGuest({ ...guest, phone: v.replace(/[\s-]/g, "") })} placeholder="01XXXXXXXXX" />
                <Input label="Email" required type="email" className="sm:col-span-2" value={guest.email} onChange={(v) => setGuest({ ...guest, email: v })} placeholder="you@example.com" />
                <label className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className="text-sm font-bold">Special requests <span className="font-normal text-ink/50">(optional)</span></span>
                  <textarea rows={3} maxLength={1000} value={guest.requests} onChange={(e) => setGuest({ ...guest, requests: e.target.value })} placeholder="Which ship you're arriving on, dietary needs, celebrations…" className="rounded-xl border border-ink/15 bg-white px-4 py-3 outline-none focus:border-coral focus:ring-4 focus:ring-coral/15" />
                </label>
              </div>
              <Actions onBack={() => setStep(0)} next="Continue to payment" />
            </form>
          )}

          {step === 2 && selected && q && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                confirm();
              }}
            >
              <h3 className="font-display text-3xl font-semibold">Payment</h3>
              <Summary type={selected} checkIn={checkIn} checkOut={checkOut} guests={guests} lines={q.lines} total={q.total} />

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {(
                  [
                    { id: "resort", title: "Pay at resort", note: "Booking stays pending until we confirm by phone." },
                    { id: "bkash", title: `${pricing.depositPct}% advance · bKash`, note: "Confirms instantly." },
                    { id: "nagad", title: `${pricing.depositPct}% advance · Nagad`, note: "Confirms instantly." },
                    { id: "card", title: `${pricing.depositPct}% advance · Card`, note: "Visa / Mastercard / Amex via secure gateway." },
                  ] as { id: PayMethod; title: string; note: string }[]
                ).map((p) => (
                  <label key={p.id} className={`flex cursor-pointer gap-3 rounded-2xl border-2 bg-white p-4 transition ${pay === p.id ? "border-coral shadow-lg shadow-coral/10" : "border-transparent ring-1 ring-ink/10"}`}>
                    <input type="radio" name="pay" className="mt-1 accent-coral" checked={pay === p.id} onChange={() => setPay(p.id)} />
                    <span>
                      <strong className="block">{p.title}</strong>
                      <small className="text-ink/60">{p.note}</small>
                    </span>
                  </label>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between rounded-2xl bg-ink p-5 text-white">
                <span className="text-sm opacity-80">{pay === "resort" ? "Due now" : `Advance due now (${pricing.depositPct}%)`}</span>
                <span className="font-display text-2xl font-semibold">{formatBDT(dueNow)}</span>
              </div>

              <label className="mt-5 flex items-start gap-3 text-sm">
                <input type="checkbox" required className="mt-1 accent-coral" />
                I agree to the cancellation policy: free until 48 hours before check-in; later cancellations and no-shows forfeit the advance.
              </label>
              <p className="mt-3 text-xs text-ink/50">Demo: no real payment is taken. In the full system this step hands off to SSLCommerz / bKash.</p>
              {error && <p className="mt-4 rounded-xl bg-coral/10 p-3 text-sm font-semibold text-coral-dark">{error}</p>}

              <Actions onBack={() => setStep(1)} next={pending ? "Processing…" : "Confirm booking"} disabled={pending} />
            </form>
          )}

          {step === 3 && booking && selected && (
            <div className="text-center">
              <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-lagoon/15 text-lagoon">
                <svg viewBox="0 0 24 24" className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </div>
              <h3 className="mt-5 font-display text-4xl font-semibold">See you on the island!</h3>
              <p className="mt-2 text-ink/60">Your booking ID</p>
              <p className="mt-1 inline-block rounded-2xl bg-sand px-6 py-3 font-mono text-3xl font-bold tracking-widest text-coral">{booking.id}</p>
              <div className="mx-auto mt-6 max-w-md space-y-2 rounded-2xl bg-white p-5 text-left text-sm ring-1 ring-ink/5">
                <Row k="Status" v={<StatusBadge status={booking.status} />} />
                <Row k="Room" v={`${selected.name} · #${booking.roomNumber}`} />
                <Row k="Dates" v={`${formatDate(booking.checkIn)} → ${formatDate(booking.checkOut)}`} />
                <Row k="Guests" v={booking.guests} />
                <Row k="Total" v={formatBDT(booking.total)} />
                <Row k="Paid" v={`${formatBDT(booking.paid)} (${booking.paymentStatus})`} />
              </div>
              <p className="mx-auto mt-5 max-w-md text-sm text-ink/60">
                {booking.status === "Pending" ? "We'll call you within 24 hours to confirm. " : "Your room is confirmed. "}
                Keep your booking ID — you can look it up any time under “My Booking”.
              </p>
              <button onClick={onClose} className="mt-6 rounded-full bg-ink px-8 py-3 font-bold text-white hover:bg-navy">
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BookingModal;

const MiniField = ({ label, children }: { label: string; children: React.ReactNode }) => {
  return (
    <label className="flex flex-col gap-0.5 rounded-xl px-3 py-2 hover:bg-sand/60">
      <span className="text-[11px] font-bold uppercase tracking-widest text-ink/50">{label}</span>
      {children}
    </label>
  );
};

const Input = ({
  label,
  value,
  onChange,
  className = "",
  ...rest
}: { label: string; value: string; onChange: (v: string) => void; className?: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) => {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-sm font-bold">{label}</span>
      <input {...rest} value={value} onChange={(e) => onChange(e.target.value)} className="rounded-xl border border-ink/15 bg-white px-4 py-3 outline-none focus:border-coral focus:ring-4 focus:ring-coral/15" />
    </label>
  );
};

const Actions = ({ onBack, next, disabled }: { onBack: () => void; next: string; disabled?: boolean }) => {
  return (
    <div className="mt-8 flex justify-between gap-3">
      <button type="button" onClick={onBack} className="rounded-full border border-ink/20 px-6 py-3 font-bold hover:bg-ink/5">
        ← Back
      </button>
      <button type="submit" disabled={disabled} className="rounded-full bg-coral px-7 py-3 font-bold text-white transition hover:bg-coral-dark disabled:opacity-60">
        {next}
      </button>
    </div>
  );
};

const Summary = ({ type, checkIn, checkOut, guests, lines, total }: { type: RoomType; checkIn: string; checkOut: string; guests: number; lines: { date: string; rate: number }[]; total: number }) => {
  return (
    <div className="mt-5 rounded-2xl bg-white p-5 text-sm ring-1 ring-ink/5">
      <p className="font-display text-lg font-semibold">{type.name}</p>
      <p className="text-ink/60">
        {formatDate(checkIn)} → {formatDate(checkOut)} · {guests} {guests === 1 ? "guest" : "guests"}
      </p>
      <ul className="mt-3 space-y-1 border-t border-dashed border-ink/15 pt-3">
        {lines.map((l) => (
          <li key={l.date} className="flex justify-between text-ink/70">
            <span>{formatDate(l.date)}</span>
            <span>{formatBDT(l.rate)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 flex justify-between border-t border-ink/10 pt-3 font-bold">
        <span>Total (breakfast included)</span>
        <span>{formatBDT(total)}</span>
      </p>
    </div>
  );
};

const Row = ({ k, v }: { k: string; v: React.ReactNode }) => {
  return (
    <p className="flex justify-between gap-4">
      <span className="text-ink/55">{k}</span>
      <span className="text-right font-semibold">{v}</span>
    </p>
  );
};
