"use client";

import Link from "next/link";
import { Booking, RoomType, formatBDT, formatShort, fromISO } from "@/lib/rooms";
import StatusBadge from "@/components/StatusBadge";
import QuickStatus from "@/components/admin/QuickStatus";
import { LoadState, PageHeader, useApiData } from "@/components/admin/ui";

type Dashboard = {
  today: string;
  totalRooms: number;
  arrivals: Booking[];
  departures: Booking[];
  inHouse: Booking[];
  pending: Booking[];
  recent: Booking[];
  money: { bookedThisMonth: number; collectedThisMonth: number; outstanding: number };
  occupancy: { date: string; occupied: number; pct: number }[];
};

const DashboardPage = () => {
  const { data, error, loading, reload } = useApiData<Dashboard>("/api/admin/dashboard");
  const rooms = useApiData<RoomType[]>("/api/admin/rooms");
  if (!data) return <LoadState error={error} loading={loading} />;

  const typeName = (id: string) => rooms.data?.find((t) => t.id === id)?.name ?? id;
  const tonight = data.occupancy[0];
  const dateLabel = fromISO(data.today).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Front desk"
        sub={dateLabel}
        action={
          <div className="flex gap-2">
            <button onClick={reload} className="rounded-lg border border-ink/15 bg-white px-3 py-2 text-sm font-bold hover:bg-ink/5">Refresh</button>
            <Link href="/admin/bookings?new=1" className="rounded-lg bg-coral px-4 py-2 text-sm font-bold text-white hover:bg-coral-dark">+ New booking</Link>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Arrivals today" value={data.arrivals.length} sub={`${data.departures.length} departures due`} />
        <Kpi label="In-house guests" value={data.inHouse.reduce((s, b) => s + b.guests, 0)} sub={`${data.inHouse.length} rooms checked in`} />
        <Kpi label="Occupancy tonight" value={`${tonight?.pct ?? 0}%`} sub={`${tonight?.occupied ?? 0} of ${data.totalRooms} rooms`} />
        <Kpi label="Waiting to confirm" value={data.pending.length} sub="pay-at-resort bookings" highlight={data.pending.length > 0} />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="Arrivals today" empty="No arrivals today." className="xl:col-span-2">
          {data.arrivals.map((b) => (
            <Row key={b.id} b={b} typeName={typeName}>
              {b.status === "Pending" && <QuickStatus code={b.id} to="Confirmed" label="Confirm" variant="ghost" onDone={reload} />}
              <QuickStatus code={b.id} to="Checked-in" label="Check in" onDone={reload} />
            </Row>
          ))}
        </Panel>
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink/5">
          <h2 className="font-display text-lg font-semibold">Money</h2>
          <dl className="mt-4 space-y-4">
            <Money label="Booked this month" value={formatBDT(data.money.bookedThisMonth)} />
            <Money label="Collected on those bookings" value={formatBDT(data.money.collectedThisMonth)} />
            <Money label="Outstanding on current & upcoming stays" value={formatBDT(data.money.outstanding)} strong />
          </dl>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Departures today" empty="No check-outs due today.">
          {data.departures.map((b) => (
            <Row key={b.id} b={b} typeName={typeName}>
              {b.total > b.paid && <span className="text-xs font-bold text-rose-700">Due {formatBDT(b.total - b.paid)}</span>}
              <QuickStatus code={b.id} to="Checked-out" label="Check out" onDone={reload} />
            </Row>
          ))}
        </Panel>
        <Panel title="Waiting to confirm" empty="Nothing waiting — all caught up.">
          {data.pending.map((b) => (
            <Row key={b.id} b={b} typeName={typeName} showDates>
              <a href={`tel:${b.guest.phone}`} className="text-xs font-bold text-lagoon hover:underline">Call</a>
              <QuickStatus code={b.id} to="Confirmed" label="Confirm" onDone={reload} />
            </Row>
          ))}
        </Panel>
      </div>

      <OccupancyChart days={data.occupancy} totalRooms={data.totalRooms} />

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink/5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Latest bookings</h2>
          <Link href="/admin/bookings" className="text-sm font-bold text-lagoon hover:underline">See all →</Link>
        </div>
        {data.recent.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink/50">No bookings yet. They appear here as soon as guests book on the website.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-ink/45">
                <tr><th className="py-2 pr-4">ID</th><th className="pr-4">Guest</th><th className="pr-4">Room</th><th className="pr-4">Stay</th><th className="pr-4">Total</th><th className="pr-4">Status</th><th>Source</th></tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {data.recent.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 pr-4 font-mono text-xs font-bold">{b.id}</td>
                    <td className="pr-4 font-semibold">{b.guest.name}</td>
                    <td className="pr-4">{typeName(b.roomTypeId)} · {b.roomNumber}</td>
                    <td className="whitespace-nowrap pr-4">{formatShort(b.checkIn)} → {formatShort(b.checkOut)}</td>
                    <td className="pr-4">{formatBDT(b.total)}</td>
                    <td className="pr-4"><StatusBadge status={b.status} /></td>
                    <td className="capitalize text-ink/60">{b.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default DashboardPage;

const Kpi = ({ label, value, sub, highlight }: { label: string; value: React.ReactNode; sub: string; highlight?: boolean }) => {
  return (
    <div className={`rounded-2xl p-5 shadow-sm ring-1 ${highlight ? "bg-amber-50 ring-amber-200" : "bg-white ring-ink/5"}`}>
      <p className="text-xs font-bold uppercase tracking-wide text-ink/50">{label}</p>
      <p className="mt-2 font-display text-4xl font-semibold">{value}</p>
      <p className="mt-1 text-sm text-ink/55">{sub}</p>
    </div>
  );
};

const Money = ({ label, value, strong }: { label: string; value: string; strong?: boolean }) => {
  return (
    <div>
      <dt className="text-sm text-ink/55">{label}</dt>
      <dd className={`font-display text-2xl font-semibold ${strong ? "text-coral-dark" : ""}`}>{value}</dd>
    </div>
  );
};

const Panel = ({ title, empty, children, className = "" }: { title: string; empty: string; children: React.ReactNode[]; className?: string }) => {
  return (
    <section className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink/5 ${className}`}>
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      {children.length === 0 ? <p className="py-6 text-center text-sm text-ink/50">{empty}</p> : <ul className="mt-3 divide-y divide-ink/5">{children}</ul>}
    </section>
  );
};

const Row = ({ b, typeName, showDates, children }: { b: Booking; typeName: (id: string) => string; showDates?: boolean; children: React.ReactNode }) => {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="font-semibold">{b.guest.name} <span className="font-mono text-xs text-ink/45">{b.id}</span></p>
        <p className="text-sm text-ink/55">
          Room {b.roomNumber} · {typeName(b.roomTypeId)} · {b.guests} {b.guests === 1 ? "guest" : "guests"}
          {showDates && ` · ${formatShort(b.checkIn)} → ${formatShort(b.checkOut)}`}
        </p>
        {b.guest.requests && <p className="mt-0.5 text-xs italic text-ink/55">“{b.guest.requests}”</p>}
      </div>
      <div className="flex items-center gap-2">
        <StatusBadge status={b.paymentStatus} />
        {children}
      </div>
    </li>
  );
};

/** Single-series bar chart (rooms occupied per night): one hue, thin rounded bars, hover tooltip, table fallback. */
const OccupancyChart = ({ days, totalRooms }: { days: Dashboard["occupancy"]; totalRooms: number }) => {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink/5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-lg font-semibold">Occupancy, next 14 nights</h2>
        <p className="text-sm text-ink/55">Rooms occupied out of {totalRooms}</p>
      </div>
      <div className="relative mt-6 h-48">
        {[100, 50, 0].map((g) => (
          <div key={g} className="absolute inset-x-0 flex items-center gap-2" style={{ bottom: `${g}%` }}>
            <span className="w-9 -translate-y-1/2 text-right text-[11px] text-ink/40">{g}%</span>
            <span className="h-px flex-1 -translate-y-1/2 bg-ink/[0.07]" />
          </div>
        ))}
        <div className="absolute inset-y-0 left-11 right-0 flex items-end gap-1.5">
          {days.map(({ date, occupied, pct }) => (
            <div key={date} className="group relative flex h-full flex-1 items-end justify-center">
              <div className="w-full max-w-7 rounded-t-[4px] bg-lagoon transition group-hover:bg-navy" style={{ height: `${Math.max(pct, occupied > 0 ? 2 : 0)}%` }} />
              <div className="pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-xs text-white shadow-lg group-hover:block">
                <strong>{formatShort(date)}</strong> · {occupied}/{totalRooms} rooms · {pct}%
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="ml-11 mt-2 flex gap-1.5">
        {days.map(({ date }, i) => (
          <span key={date} className={`flex-1 text-center text-[11px] ${i === 0 ? "font-bold text-ink" : "text-ink/45"}`}>
            {i === 0 ? "Tonight" : i % 2 === 0 ? formatShort(date) : ""}
          </span>
        ))}
      </div>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-ink/55">Show as table</summary>
        <table className="mt-2 w-full max-w-md text-left">
          <thead className="text-xs text-ink/45"><tr><th>Night of</th><th>Rooms occupied</th><th>Occupancy</th></tr></thead>
          <tbody>{days.map(({ date, occupied, pct }) => <tr key={date}><td>{formatShort(date)}</td><td>{occupied} / {totalRooms}</td><td>{pct}%</td></tr>)}</tbody>
        </table>
      </details>
    </section>
  );
};
