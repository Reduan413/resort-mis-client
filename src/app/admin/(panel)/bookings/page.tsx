"use client";

import { useSyncExternalStore } from "react";
import BookingsManager from "@/components/admin/BookingsManager";

const subscribe = () => () => {};

const BookingsPage = () => {
  // ?new=1 opens the walk-in form (read on the client; no server render needed)
  const openNew = useSyncExternalStore(subscribe, () => new URLSearchParams(window.location.search).get("new") === "1", () => false);
  return <BookingsManager key={String(openNew)} openNew={openNew} />;
};

export default BookingsPage;
