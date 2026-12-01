"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { api, errorMessage } from "@/lib/api";

/** GET an API endpoint; re-fetches when `path` changes. `reload()` refetches. */
export const useApiData = <T,>(path: string | null) => {
  const [state, setState] = useState<{ path: string | null; data: T | null; error: string | null }>({ path: null, data: null, error: null });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!path) return;
    let cancelled = false;
    api<T>(path)
      .then((data) => !cancelled && setState({ path, data, error: null }))
      .catch((e: unknown) => !cancelled && setState((s) => ({ path, data: s.data, error: errorMessage(e) })));
    return () => {
      cancelled = true;
    };
  }, [path, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data: state.data, error: state.error, loading: state.path !== path, reload };
};

/** Run a write call (POST/PUT/PATCH/DELETE), show its outcome, then call onOk (e.g. reload). */
export const useMutation = () => {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = (fn: () => Promise<unknown>, success: string, onOk?: () => void) =>
    start(async () => {
      try {
        await fn();
        setMsg({ ok: true, text: success });
        onOk?.();
      } catch (e) {
        setMsg({ ok: false, text: errorMessage(e) });
      }
    });
  return { pending, msg, run, clear: () => setMsg(null) };
};

export const Msg = ({ msg }: { msg: { ok: boolean; text: string } | null }) => {
  if (!msg) return null;
  return (
    <p role="status" className={`rounded-lg px-3 py-2 text-sm font-semibold ${msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-700"}`}>
      {msg.text}
    </p>
  );
};

export const LoadState = ({ error, loading }: { error: string | null; loading: boolean }) => {
  if (error) return <p className="rounded-2xl bg-rose-50 p-6 text-sm font-semibold text-rose-700">Couldn’t load: {error}</p>;
  if (loading)
    return (
      <div className="animate-pulse space-y-4" aria-label="Loading">
        <div className="h-8 w-56 rounded-lg bg-ink/10" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-28 rounded-2xl bg-ink/5" />)}
        </div>
        <div className="h-72 rounded-2xl bg-ink/5" />
      </div>
    );
  return null;
};

export const Button = ({
  variant = "primary",
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" | "dark" }) => {
  const styles = {
    primary: "bg-coral text-white hover:bg-coral-dark",
    dark: "bg-ink text-white hover:bg-navy",
    ghost: "border border-ink/15 bg-white text-ink hover:bg-ink/5",
    danger: "border border-rose-200 bg-white text-rose-700 hover:bg-rose-50",
  }[variant];
  return (
    <button
      {...rest}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`}
    />
  );
};

const inputCls = "w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-sm outline-none transition focus:border-lagoon focus:ring-4 focus:ring-lagoon/15";

export const Field = ({ label, hint, className = "", children }: { label: string; hint?: string; className?: string; children: React.ReactNode }) => {
  return (
    <label className={`flex flex-col gap-1 ${className}`}>
      <span className="text-xs font-bold uppercase tracking-wide text-ink/55">{label}</span>
      {children}
      {hint && <span className="text-xs text-ink/45">{hint}</span>}
    </label>
  );
};

export const TextInput = (props: React.InputHTMLAttributes<HTMLInputElement>) => {
  return <input {...props} className={`${inputCls} ${props.className ?? ""}`} />;
};

export const TextArea = (props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => {
  return <textarea {...props} className={`${inputCls} ${props.className ?? ""}`} />;
};

export const Select = (props: React.SelectHTMLAttributes<HTMLSelectElement>) => {
  return <select {...props} className={`${inputCls} ${props.className ?? ""}`} />;
};

export const Card = ({ title, action, children, className = "" }: { title?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string }) => {
  return (
    <section className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink/5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="font-display text-lg font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
};

export const PageHeader = ({ title, sub, action }: { title: string; sub?: React.ReactNode; action?: React.ReactNode }) => {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        {sub && <p className="text-sm text-ink/55">{sub}</p>}
        <h1 className="font-display text-3xl font-semibold">{title}</h1>
      </div>
      {action}
    </header>
  );
};

/** Small image preview for a photo field (Unsplash id, /path or URL). */
export const PhotoPreview = ({ src }: { src: string }) => {
  if (!src) return <div className="grid h-20 w-28 shrink-0 place-items-center rounded-lg bg-sand text-xs text-ink/40">No photo</div>;
  const url = src.startsWith("/") || /^https?:\/\//.test(src) ? src : `https://images.unsplash.com/${src}?auto=format&fit=crop&w=240&q=60`;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="" className="h-20 w-28 shrink-0 rounded-lg object-cover ring-1 ring-ink/10" />;
};
