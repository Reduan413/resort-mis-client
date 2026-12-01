const TONES: Record<string, string> = {
  Pending: "bg-amber-100 text-amber-800",
  Confirmed: "bg-teal-100 text-teal-800",
  "Checked-in": "bg-sky-100 text-sky-800",
  "Checked-out": "bg-slate-200 text-slate-700",
  Cancelled: "bg-rose-100 text-rose-700",
  "No-show": "bg-rose-100 text-rose-700",
  Unpaid: "bg-rose-50 text-rose-700",
  Partial: "bg-amber-50 text-amber-800",
  Paid: "bg-emerald-100 text-emerald-800",
};

const StatusBadge = ({ status }: { status: string }) => {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${TONES[status] ?? "bg-ink/10 text-ink"}`}>{status}</span>;
};

export default StatusBadge;
