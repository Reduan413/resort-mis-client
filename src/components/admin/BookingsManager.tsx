"use client";

import { useEffect, useState } from "react";
import { createAdminBooking, updateBooking } from "@/lib/api";
import { BOOKING_STATUSES, Booking, BookingStatus, PayMethod, Pricing, RoomType, addDays, formatBDT, formatDate, formatShort, quote, toISO } from "@/lib/rooms";
import StatusBadge from "@/components/StatusBadge";
import { Button, Card, Field, LoadState, Msg, PageHeader, Select, TextArea, TextInput, useApiData, useMutation } from "./ui";

type View = "upcoming" | "in-house" | "past" | "all";
const ACTIVE: BookingStatus[] = ["Pending", "Confirmed", "Checked-in", "Checked-out"];

/** Room numbers of a type that have no active booking overlapping [checkIn, checkOut). */
const useFreeRooms = (type: RoomType | undefined, checkIn: string, checkOut: string, ignoreCode?: string) => {
  const valid = !!type && checkOut > checkIn;
  const { data } = useApiData<Booking[]>(valid ? `/api/admin/bookings?view=all&from=${checkIn}&to=${checkOut}&limit=500` : null);
  if (!valid || !data) return null;
  const busy = new Set(data.filter((b) => b.id !== ignoreCode && ACTIVE.includes(b.status)).map((b) => b.roomNumber));
  return type.roomNumbers.filter((n) => !busy.has(n));
};

const BookingsManager = ({ openNew }: { openNew: boolean }) => {
  const [view, setView] = useState<View>("upcoming");
  const [status, setStatus] = useState<"" | BookingStatus>("");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [showNew, setShowNew] = useState(openNew);

  // debounce search typing
  useEffect(() => {
    const t = setTimeout(() => setQuery(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  const params = new URLSearchParams({ view, ...(status && { status }), ...(query && { q: query }) });
  const list = useApiData<Booking[]>(`/api/admin/bookings?${params}`);
  const rooms = useApiData<RoomType[]>("/api/admin/rooms");
  const settings = useApiData<{ pricing: Pricing }>("/api/admin/settings");
  const typeName = (id: string) => rooms.data?.find((t) => t.id === id)?.name ?? id;

  const exportCsv = () => {
    const head = ["id", "status", "payment", "guest", "phone", "email", "roomType", "room", "checkIn", "checkOut", "guests", "total", "paid", "source", "createdAt"];
    const rows = (list.data ?? []).map((b) => [b.id, b.status, b.paymentStatus, b.guest.name, b.guest.phone, b.guest.email, typeName(b.roomTypeId), b.roomNumber, b.checkIn, b.checkOut, b.guests, b.total, b.paid, b.source, b.createdAt]);
    const csv = [head, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `bookings-${view}-${toISO(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Bookings"
        action={
          <div className="flex gap-2">
            <Button variant="ghost" onClick={exportCsv} disabled={!list.data?.length}>Export CSV</Button>
            <Button onClick={() => setShowNew((s) => !s)}>{showNew ? "Close form" : "+ New booking"}</Button>
          </div>
        }
      />

      {showNew && rooms.data && settings.data && (
        <WalkInForm rooms={rooms.data} pricing={settings.data.pricing} onDone={() => { setShowNew(false); list.reload(); }} />
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-lg bg-white p-1 ring-1 ring-ink/10">
          {(["upcoming", "in-house", "past", "all"] as View[]).map((v) => (
            <button key={v} onClick={() => setView(v)} className={`rounded-md px-3 py-1.5 text-sm font-semibold capitalize ${view === v ? "bg-ink text-white" : "text-ink/60 hover:text-ink"}`}>
              {v}
            </button>
          ))}
        </div>
        <Select value={status} onChange={(e) => setStatus(e.target.value as BookingStatus | "")} className="!w-auto" aria-label="Status">
          <option value="">All statuses</option>
          {BOOKING_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </Select>
        <TextInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, ID, room…" className="!w-72" aria-label="Search" />
        <span className="ml-auto text-sm text-ink/50">{list.data ? `${list.data.length} shown` : ""}</span>
      </div>

      {!list.data ? (
        <LoadState error={list.error} loading={list.loading} />
      ) : (
        <div className={`overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-ink/5 transition-opacity ${list.loading ? "opacity-60" : ""}`}>
          {list.data.length === 0 ? (
            <p className="p-10 text-center text-sm text-ink/50">No bookings match these filters.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-ink/[0.03] text-xs uppercase tracking-wide text-ink/50">
                  <tr><th className="px-4 py-3">Booking</th><th className="px-4">Guest</th><th className="px-4">Room</th><th className="px-4">Stay</th><th className="px-4">Total / paid</th><th className="px-4">Status</th><th className="px-4" /></tr>
                </thead>
                <tbody className="divide-y divide-ink/5">
                  {list.data.map((b) => (
                    <BookingRow key={b.id} b={b} typeName={typeName} open={openId === b.id} onToggle={() => setOpenId(openId === b.id ? null : b.id)} rooms={rooms.data ?? []} onChanged={list.reload} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default BookingsManager;

const BookingRow = ({ b, typeName, open, onToggle, rooms, onChanged }: { b: Booking; typeName: (id: string) => string; open: boolean; onToggle: () => void; rooms: RoomType[]; onChanged: () => void }) => {
  return (
    <>
      <tr className={`cursor-pointer transition hover:bg-sand/40 ${open ? "bg-sand/50" : ""}`} onClick={onToggle}>
        <td className="px-4 py-3">
          <p className="font-mono text-xs font-bold">{b.id}</p>
          <p className="text-xs capitalize text-ink/45">{b.source} · {formatShort(b.createdAt.slice(0, 10))}</p>
        </td>
        <td className="px-4"><p className="font-semibold">{b.guest.name}</p><p className="text-xs text-ink/50">{b.guest.phone}</p></td>
        <td className="px-4"><p className="font-semibold">{b.roomNumber}</p><p className="text-xs text-ink/50">{typeName(b.roomTypeId)}</p></td>
        <td className="whitespace-nowrap px-4">{formatShort(b.checkIn)} → {formatShort(b.checkOut)}<p className="text-xs text-ink/50">{b.guests} {b.guests === 1 ? "guest" : "guests"}</p></td>
        <td className="whitespace-nowrap px-4">{formatBDT(b.total)}<p className="text-xs"><StatusBadge status={b.paymentStatus} /> <span className="text-ink/50">{formatBDT(b.paid)}</span></p></td>
        <td className="px-4"><StatusBadge status={b.status} /></td>
        <td className="px-4 text-right text-ink/40">{open ? "▴" : "▾"}</td>
      </tr>
      {open && (
        <tr className="bg-sand/30">
          <td colSpan={7} className="px-4 pb-5 pt-1"><BookingDetail b={b} rooms={rooms} onChanged={onChanged} /></td>
        </tr>
      )}
    </>
  );
};

const NEXT_STEPS: Record<BookingStatus, { to: BookingStatus; label: string; variant: "dark" | "ghost" | "danger" }[]> = {
  Pending: [{ to: "Confirmed", label: "Confirm", variant: "dark" }, { to: "Cancelled", label: "Cancel", variant: "danger" }],
  Confirmed: [{ to: "Checked-in", label: "Check in", variant: "dark" }, { to: "No-show", label: "No-show", variant: "danger" }, { to: "Cancelled", label: "Cancel", variant: "danger" }],
  "Checked-in": [{ to: "Checked-out", label: "Check out", variant: "dark" }],
  "Checked-out": [],
  Cancelled: [{ to: "Confirmed", label: "Restore", variant: "ghost" }],
  "No-show": [{ to: "Confirmed", label: "Restore", variant: "ghost" }],
};

const BookingDetail = ({ b, rooms, onChanged }: { b: Booking; rooms: RoomType[]; onChanged: () => void }) => {
  const statusAct = useMutation();
  const payAct = useMutation();
  const moveAct = useMutation();
  const notesAct = useMutation();
  const [amount, setAmount] = useState(String(b.total - b.paid || ""));
  const [method, setMethod] = useState<PayMethod>("cash");
  const [notes, setNotes] = useState(b.notes ?? "");
  const type = rooms.find((t) => t.id === b.roomTypeId);
  const free = useFreeRooms(type, b.checkIn, b.checkOut, b.id)?.filter((n) => n !== b.roomNumber) ?? [];
  const [target, setTarget] = useState("");
  const patch = (body: object) => updateBooking(b.id, body);

  return (
    <div className="grid gap-4 rounded-xl bg-white p-4 ring-1 ring-ink/5 lg:grid-cols-3">
      <div className="space-y-1 text-sm">
        <h3 className="mb-2 font-bold">Guest</h3>
        <p>{b.guest.name}</p>
        <p><a className="text-lagoon hover:underline" href={`tel:${b.guest.phone}`}>{b.guest.phone}</a></p>
        {b.guest.email && <p><a className="text-lagoon hover:underline" href={`mailto:${b.guest.email}`}>{b.guest.email}</a></p>}
        <p className="text-ink/55">{formatDate(b.checkIn)} → {formatDate(b.checkOut)}</p>
        {b.guest.requests && <p className="mt-2 rounded-lg bg-sand/60 p-2 italic">“{b.guest.requests}”</p>}
        <div className="pt-2">
          <TextArea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Staff notes…" aria-label="Staff notes" />
          <div className="mt-1 flex items-center gap-2">
            <Button variant="ghost" className="px-2.5 py-1 text-xs" disabled={notesAct.pending || notes === (b.notes ?? "")} onClick={() => notesAct.run(() => patch({ notes }), "Notes saved.", onChanged)}>Save notes</Button>
            <Msg msg={notesAct.msg} />
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="font-bold">Status</h3>
        <div className="flex flex-wrap gap-2">
          {NEXT_STEPS[b.status].length === 0 && <p className="text-sm text-ink/50">Stay completed.</p>}
          {NEXT_STEPS[b.status].map((s) => (
            <Button key={s.to} variant={s.variant} disabled={statusAct.pending} onClick={() => statusAct.run(() => patch({ status: s.to }), `Marked ${s.to}.`, onChanged)}>{s.label}</Button>
          ))}
        </div>
        <Msg msg={statusAct.msg} />
        {ACTIVE.includes(b.status) && b.status !== "Checked-out" && (
          <div className="pt-2">
            <h3 className="mb-2 font-bold">Move room</h3>
            {free.length === 0 ? (
              <p className="text-sm text-ink/50">No other {type?.name ?? ""} room is free for these dates.</p>
            ) : (
              <div className="flex gap-2">
                <Select value={target || free[0]} onChange={(e) => setTarget(e.target.value)} className="!w-auto" aria-label="Move to room">
                  {free.map((rn) => <option key={rn}>{rn}</option>)}
                </Select>
                <Button variant="ghost" disabled={moveAct.pending} onClick={() => { const to = target || free[0]; moveAct.run(() => patch({ roomNumber: to }), `Moved to room ${to}.`, onChanged); }}>Move</Button>
              </div>
            )}
            <div className="mt-2"><Msg msg={moveAct.msg} /></div>
          </div>
        )}
      </div>

      <div className="space-y-3">
        <h3 className="font-bold">Payment</h3>
        <p className="text-sm">
          Total {formatBDT(b.total)} · Paid {formatBDT(b.paid)} ·{" "}
          <strong className={b.total - b.paid > 0 ? "text-rose-700" : "text-emerald-700"}>Balance {formatBDT(b.total - b.paid)}</strong>
        </p>
        {b.total > b.paid && (
          <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); payAct.run(() => patch({ payment: { amount: Number(amount), method } }), "Payment recorded.", onChanged); }}>
            <TextInput type="number" min={1} max={b.total - b.paid} value={amount} onChange={(e) => setAmount(e.target.value)} className="!w-32" aria-label="Amount" />
            <Select value={method} onChange={(e) => setMethod(e.target.value as PayMethod)} className="!w-auto" aria-label="Method">
              <option value="cash">Cash</option><option value="bkash">bKash</option><option value="nagad">Nagad</option><option value="card">Card</option>
            </Select>
            <Button variant="dark" disabled={payAct.pending}>Record</Button>
          </form>
        )}
        <Msg msg={payAct.msg} />
      </div>
    </div>
  );
};

const WalkInForm = ({ rooms, pricing, onDone }: { rooms: RoomType[]; pricing: Pricing; onDone: () => void }) => {
  const { pending, msg, run } = useMutation();
  const today = toISO(new Date());
  const [f, setF] = useState({ roomTypeId: rooms[0]?.id ?? "", roomNumber: "", checkIn: today, checkOut: addDays(today, 1), guests: 2, name: "", phone: "", email: "", requests: "", paid: 0, payMethod: "cash" as PayMethod });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));
  const type = rooms.find((t) => t.id === f.roomTypeId);
  const free = useFreeRooms(type, f.checkIn, f.checkOut);
  const q = type && f.checkOut > f.checkIn ? quote(type, f.checkIn, f.checkOut, pricing) : null;

  return (
    <Card title="New booking (phone / walk-in)">
      <form
        className="grid gap-4 md:grid-cols-4"
        onSubmit={(e) => {
          e.preventDefault();
          run(
            () => createAdminBooking({ roomTypeId: f.roomTypeId, roomNumber: f.roomNumber || undefined, checkIn: f.checkIn, checkOut: f.checkOut, guests: f.guests, guest: { name: f.name, phone: f.phone, email: f.email, requests: f.requests }, paid: f.paid, payMethod: f.payMethod }),
            "Booking created.",
            onDone,
          );
        }}
      >
        <Field label="Room type">
          <Select value={f.roomTypeId} onChange={(e) => { set("roomTypeId", e.target.value); set("roomNumber", ""); }}>
            {rooms.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
        </Field>
        <Field label="Room" hint={free === null ? "Checking…" : free.length ? `${free.length} free for these dates` : "None free for these dates"}>
          <Select value={f.roomNumber} onChange={(e) => set("roomNumber", e.target.value)} disabled={!free?.length}>
            <option value="">Auto-assign</option>
            {free?.map((rn) => <option key={rn}>{rn}</option>)}
          </Select>
        </Field>
        <Field label="Check-in"><TextInput type="date" value={f.checkIn} onChange={(e) => set("checkIn", e.target.value)} required /></Field>
        <Field label="Check-out"><TextInput type="date" value={f.checkOut} min={f.checkIn} onChange={(e) => set("checkOut", e.target.value)} required /></Field>
        <Field label="Guest name"><TextInput value={f.name} onChange={(e) => set("name", e.target.value)} required /></Field>
        <Field label="Mobile"><TextInput type="tel" value={f.phone} onChange={(e) => set("phone", e.target.value)} placeholder="01XXXXXXXXX" required /></Field>
        <Field label="Email (optional)"><TextInput type="email" value={f.email} onChange={(e) => set("email", e.target.value)} /></Field>
        <Field label="Guests" hint={type ? `Max ${type.capacity}` : undefined}><TextInput type="number" min={1} max={type?.capacity ?? 10} value={f.guests} onChange={(e) => set("guests", Number(e.target.value))} /></Field>
        <Field label="Notes / requests" className="md:col-span-2"><TextArea rows={2} value={f.requests} onChange={(e) => set("requests", e.target.value)} /></Field>
        <Field label="Paid now (৳)"><TextInput type="number" min={0} max={q?.total} value={f.paid} onChange={(e) => set("paid", Number(e.target.value))} /></Field>
        <Field label="Method">
          <Select value={f.payMethod} onChange={(e) => set("payMethod", e.target.value as PayMethod)}>
            <option value="cash">Cash</option><option value="bkash">bKash</option><option value="nagad">Nagad</option><option value="card">Card</option>
          </Select>
        </Field>
        <div className="flex flex-wrap items-center gap-3 md:col-span-4">
          <p className="text-sm">{q ? <>Total <strong>{formatBDT(q.total)}</strong> for {q.nights} {q.nights === 1 ? "night" : "nights"} (season &amp; weekend rates applied)</> : "Pick valid dates"}</p>
          <Button className="ml-auto" disabled={pending || !free?.length}>{pending ? "Saving…" : "Create booking"}</Button>
        </div>
        <div className="md:col-span-4"><Msg msg={msg} /></div>
      </form>
    </Card>
  );
};
