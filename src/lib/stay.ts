import { useSyncExternalStore } from "react";
import { Pricing, addDays, isInSeason, toISO } from "./rooms";

/** Tomorrow → +2 nights, moved forward to the next season opening if needed. */
export const defaultStay = (today: string, p: Pricing) => {
  let checkIn = addDays(today, 1);
  for (let i = 0; i < 366 && !isInSeason(checkIn, p); i++) checkIn = addDays(checkIn, 1);
  return { today, checkIn, checkOut: addDays(checkIn, 2) };
};

const noopSubscribe = () => () => {};

/** Today's date on the client, "" during prerender — so static HTML never bakes in a date. */
export const useToday = (): string => {
  return useSyncExternalStore(noopSubscribe, () => toISO(new Date()), () => "");
};
