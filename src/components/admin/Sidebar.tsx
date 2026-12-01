"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getMe, logout } from "@/lib/api";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: "M3 12l9-8 9 8M5 10v10h5v-6h4v6h5V10" },
  { href: "/admin/bookings", label: "Bookings", icon: "M4 5h16v15H4zM4 9h16M8 3v4M16 3v4" },
  { href: "/admin/calendar", label: "Room calendar", icon: "M3 5h18M3 12h18M3 19h18M8 3v18M14 3v18" },
  { href: "/admin/rooms", label: "Rooms & rates", icon: "M3 18v-6a2 2 0 012-2h14a2 2 0 012 2v6M3 18h18M7 10V7a2 2 0 012-2h6a2 2 0 012 2v3" },
  { href: "/admin/content", label: "Website content", icon: "M4 4h16v16H4zM8 8h8M8 12h8M8 16h5" },
  { href: "/admin/users", label: "Admin users", icon: "M16 20v-1a4 4 0 00-4-4H7a4 4 0 00-4 4v1M9.5 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM21 20v-1a4 4 0 00-3-3.85M15.5 4.15a3.5 3.5 0 010 6.7" },
];

const Sidebar = () => {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);

  // Who is signed in? (AuthGate handles the redirect when nobody is.)
  useEffect(() => {
    getMe()
      .then((d) => setUser(d?.user ?? null))
      .catch(() => {});
  }, []);

  return (
    <aside className="bg-ink text-white lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0">
      <div className="flex items-center justify-between px-5 py-4 lg:py-6">
        <Link href="/admin" className="font-display text-xl">
          Nila<em className="text-coral">Coral</em> <span className="ml-1 rounded bg-white/10 px-1.5 py-0.5 align-middle font-sans text-[10px] font-bold uppercase tracking-wider">Admin</span>
        </Link>
        <button className="rounded-lg p-2 hover:bg-white/10 lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu" aria-expanded={open}>
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} />
          </svg>
        </button>
      </div>

      <nav className={`${open ? "block" : "hidden"} space-y-1 px-3 pb-4 lg:flex lg:h-[calc(100vh-80px)] lg:flex-col`}>
        {NAV.map((n) => {
          const active = n.href === "/admin" ? path === "/admin" : path.startsWith(n.href);
          return (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${active ? "bg-white text-ink" : "text-white/70 hover:bg-white/10 hover:text-white"}`}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={n.icon} />
              </svg>
              {n.label}
            </Link>
          );
        })}
        <div className="lg:mt-auto" />
        {user && (
          <div className="mb-1 border-t border-white/10 px-3 pb-2 pt-3">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-white/50">{user.email}</p>
          </div>
        )}
        <a href="/" target="_blank" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-white/70 hover:bg-white/10 hover:text-white">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" />
          </svg>
          View website
        </a>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await logout().catch(() => {});
            router.replace("/admin/login");
          }}
        >
          <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-white/70 hover:bg-white/10 hover:text-white">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />
            </svg>
            Log out
          </button>
        </form>
      </nav>
    </aside>
  );
};

export default Sidebar;
