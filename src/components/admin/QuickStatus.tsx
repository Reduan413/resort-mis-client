"use client";

import { updateBooking } from "@/lib/api";
import type { BookingStatus } from "@/lib/rooms";
import { Button, useMutation } from "./ui";

/** One-click status change via PATCH /api/admin/bookings/:code, with inline error. */
const QuickStatus = ({ code, to, label, variant = "dark", onDone }: { code: string; to: BookingStatus; label: string; variant?: "dark" | "ghost" | "primary" | "danger"; onDone: () => void }) => {
  const { pending, msg, run } = useMutation();
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <Button variant={variant} disabled={pending} className="px-3 py-1.5 text-xs" onClick={() => run(() => updateBooking(code, { status: to }), `Marked ${to}.`, onDone)}>
        {pending ? "…" : label}
      </Button>
      {msg && !msg.ok && <span className="max-w-48 text-right text-xs font-semibold text-rose-700">{msg.text}</span>}
    </span>
  );
};

export default QuickStatus;
