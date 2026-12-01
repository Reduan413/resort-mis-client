"use client";

import { useState } from "react";
import { Booking, addDays, formatShort, fromISO, nightsBetween, toISO } from "@/lib/rooms";
import { LoadState, PageHeader, useApiData } from "@/components/admin/ui";

type Cal = { start: string; days: number; rooms: { roomNumber: string; roomTypeId: string; roomType: string }[]; bookings: Booking[] };

const TONE: Record<string, string> = {
  Pending: "bg-amber-200 text-amber-950",
  Confirmed: "bg-teal-600 text-white",
  "Checked-in": "bg-sky-700 text-white",
  "Checked-out": "bg-slate-300 text-slate-700",
};

const CalendarPage = () => {
  const [start, setStart] = useState(() => toISO(new Date()));
  const DAYS = 21;
  const { data, error, loading } = useApiData<Cal>(`/api/admin/calendar?start=${start}&days=${DAYS}`);
  const today = toISO(new Date());
  const dates = Array.from({ length: DAYS }, (_, i) => addDays(start, i));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Room calendar"
        sub={`${formatShort(start)} – ${formatShort(addDays(start, DAYS - 1))}`}
        action={
          <div className="flex gap-2">
            <button className="rounded-lg border border-ink/15 bg-white px-3 py-2 text-sm font-bold hover:bg-ink/5" onClick={() => setStart(addDays(start, -7))}>← Week</button>
            <button className="rounded-lg border border-ink/15 bg-white px-3 py-2 text-sm font-bold hover:bg-ink/5" onClick={() => setStart(today)}>Today</button>
            <button className="rounded-lg border border-ink/15 bg-white px-3 py-2 text-sm font-bold hover:bg-ink/5" onClick={() => setStart(addDays(start, 7))}>Week →</button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-3 text-xs font-semibold">
        {Object.entries(TONE).map(([s, c]) => (
          <span key={s} className="flex items-center gap-1.5"><span className={`h-3 w-5 rounded ${c}`} />{s}</span>
        ))}
      </div>

      {!data ? (
        <LoadState error={error} loading={loading} />
      ) : (
        <div className={`overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-ink/5 ${loading ? "opacity-60" : ""}`}>
          <table className="w-full border-collapse text-xs" style={{ minWidth: 140 + DAYS * 44 }}>
            <thead>
              <tr>
                <th className="sticky left-0 z-10 w-36 bg-white px-3 py-2 text-left text-ink/50">Room</th>
                {dates.map((d) => {
                  const dt = fromISO(d);
                  const weekend = dt.getDay() === 5 || dt.getDay() === 6;
                  return (
                    <th key={d} className={`w-11 border-l border-ink/5 py-2 text-center font-semibold ${d === today ? "bg-coral/10 text-coral-dark" : weekend ? "bg-ink/[0.03] text-ink/70" : "text-ink/50"}`}>
                      <span className="block text-[10px] uppercase">{dt.toLocaleDateString("en-GB", { weekday: "short" })}</span>
                      {dt.getDate()}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {data.rooms.map((r) => {
                const cells: React.ReactNode[] = [];
                for (let i = 0; i < DAYS; ) {
                  const d = dates[i];
                  const b = data.bookings.find((x) => x.roomNumber === r.roomNumber && x.checkIn <= d && x.checkOut > d);
                  if (!b) {
                    cells.push(<td key={d} className={`h-11 border-l border-t border-ink/5 ${d === today ? "bg-coral/5" : ""}`} />);
                    i++;
                    continue;
                  }
                  const span = Math.min(nightsBetween(d, b.checkOut), DAYS - i);
                  cells.push(
                    <td key={d} colSpan={span} className="h-11 border-l border-t border-ink/5 p-1">
                      <div title={`${b.id} · ${b.guest.name} · ${b.status} · ${formatShort(b.checkIn)} → ${formatShort(b.checkOut)}`} className={`flex h-full items-center truncate rounded-md px-2 font-semibold ${TONE[b.status] ?? "bg-ink/10"}`}>
                        {b.guest.name}
                      </div>
                    </td>,
                  );
                  i += span;
                }
                return (
                  <tr key={r.roomNumber}>
                    <th className="sticky left-0 z-10 border-t border-ink/5 bg-white px-3 text-left">
                      <span className="block font-bold">{r.roomNumber}</span>
                      <span className="block truncate font-normal text-ink/50">{r.roomType}</span>
                    </th>
                    {cells}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default CalendarPage;
