"use client";

// Browser client for the REST API (/api/*), built on axios. Same calls work from any other frontend or app.

import axios from "axios";
import type { Booking, Pricing, PublicBooking, SiteSettings } from "./rooms";

export class ApiRequestError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Turn anything a failed call throws into a message that can be shown to the user. */
export const errorMessage = (err: unknown): string => {
  if (err instanceof Error && err.message) return err.message;
  return "Something went wrong. Please try again.";
};

// Shared axios instance: same-origin requests (the admin cookie is sent automatically), always fresh data.
export const http = axios.create({
  headers: { "Cache-Control": "no-cache" },
});

export const api = async <T>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> => {
  try {
    const res = await http.request<T>({
      url: path,
      method: opts.method ?? (opts.body ? "POST" : "GET"),
      data: opts.body || undefined,
    });
    return res.data;
  } catch (err) {
    if (!axios.isAxiosError(err) || !err.response) {
      throw new ApiRequestError(0, "Network error — check your connection.");
    }
    const { status, data } = err.response;
    if (status === 401 && path.startsWith("/api/admin") && typeof window !== "undefined") {
      // Session expired mid-use: hard redirect from this non-React helper is intentional.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/admin/login";
    }
    // Our backend always answers errors as { error: "message" }.
    // No message + a 5xx status usually means the backend isn't running (the /api forward failed).
    const message =
      (data as { error?: string } | undefined)?.error ??
      (status >= 500 ? "Can't reach the server. Please make sure the backend is running and try again." : `Request failed (${status}).`);
    throw new ApiRequestError(status, message);
  }
};

type Id = string | number;
type AuthUser = { name: string; email: string };

// ───────────────────────── Auth ─────────────────────────

export const login = (email: string, password: string) => api("/api/auth/login", { body: { email, password } });

/** Creates the account and signs in (the backend sets the login cookie). */
export const register = (body: { name: string; email: string; password: string; code: string }) => api("/api/auth/register", { body });

export const getMe = () => api<{ user?: AuthUser }>("/api/auth/me");

export const logout = () => api("/api/auth/logout", { method: "POST" });

// ───────────────────── Public booking ─────────────────────

/** Free rooms per room type for a stay: { [roomTypeId]: count }. */
export const getAvailability = (checkIn: string, checkOut: string) =>
  api<Record<string, number>>(`/api/availability?checkIn=${checkIn}&checkOut=${checkOut}`);

export const createBooking = (body: object) => api<Booking>("/api/bookings", { body });

export const lookupBooking = (id: string, phone: string) => api<PublicBooking>("/api/bookings/lookup", { body: { id, phone } });

// ───────────────────── Admin: bookings ─────────────────────

export const createAdminBooking = (body: object) => api("/api/admin/bookings", { body });

/** Change a booking (status, room, payment…) by its booking code. */
export const updateBooking = (code: Id, body: object) => api(`/api/admin/bookings/${code}`, { method: "PATCH", body });

// ────────────────────── Admin: rooms ──────────────────────

export const createRoom = (body: object) => api("/api/admin/rooms", { body });
export const updateRoom = (id: Id, body: object) => api(`/api/admin/rooms/${id}`, { method: "PUT", body });
export const deleteRoom = (id: Id) => api(`/api/admin/rooms/${id}`, { method: "DELETE" });

// ───────────────── Admin: website content ─────────────────

export const saveSettings = (body: { site: SiteSettings; pricing: Pricing }) => api("/api/admin/settings", { method: "PUT", body });

export const createExperience = (body: object) => api("/api/admin/experiences", { body });
export const updateExperience = (id: Id, body: object) => api(`/api/admin/experiences/${id}`, { method: "PUT", body });
export const deleteExperience = (id: Id) => api(`/api/admin/experiences/${id}`, { method: "DELETE" });

export const createFaq = (body: object) => api("/api/admin/faqs", { body });
export const updateFaq = (id: Id, body: object) => api(`/api/admin/faqs/${id}`, { method: "PUT", body });
export const deleteFaq = (id: Id) => api(`/api/admin/faqs/${id}`, { method: "DELETE" });

// ────────────────────── Admin: users ──────────────────────

export const createUser = (body: object) => api("/api/admin/users", { body });
export const updateUser = (id: Id, body: object) => api(`/api/admin/users/${id}`, { method: "PUT", body });
export const deleteUser = (id: Id) => api(`/api/admin/users/${id}`, { method: "DELETE" });
