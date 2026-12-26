"use client";

import { useSyncExternalStore } from "react";
import { useSite } from "./site-data";
import { createStore } from "./store";

// Who is looking: the signed-in member, as the server sent them.

export type Member = {
  name: string;
  email: string;
  plan: "free" | "prime";
  /** The last day of the paid period, as YYYY-MM-DD. */
  primeUntil: string | null;
};

const signedOut: Member = { name: "", email: "", plan: "free", primeUntil: null };

export function useMember(): Member {
  return useSite().member ?? signedOut;
}

/** Personal settings that stay on this device. An empty time zone means "use the one on this device". */
export const settingsStore = createStore<{ zone: string; motion: boolean }>("ef-settings", {
  zone: "",
  motion: true,
}, { perUser: false });

const never = () => () => {};
const deviceZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

/** The member's time zone, or null while the page is built on the server. */
export function useZone() {
  const device = useSyncExternalStore<string | null>(never, deviceZone, () => null);
  const { zone } = settingsStore.use();
  return device === null ? null : zone || device;
}
