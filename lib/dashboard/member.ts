"use client";

import { useSyncExternalStore } from "react";
import { createStore } from "./store";

// Who is looking. Until accounts exist this is a stand-in kept in the browser, changed from the preview bar.
// When logins are ready, replace the store with the signed-in member that the server sends.

export type Member = {
  name: string;
  email: string;
  plan: "free" | "prime";
  /** The last day of the paid period, as YYYY-MM-DD. */
  primeUntil: string | null;
};

export const memberStore = createStore<Member>("ef-member", {
  name: "",
  email: "",
  plan: "free",
  primeUntil: null,
});

export const useMember = memberStore.use;

/** Personal settings that stay on this device. An empty time zone means "use the one on this device". */
export const settingsStore = createStore<{ zone: string; motion: boolean }>("ef-settings", {
  zone: "",
  motion: true,
});

const never = () => () => {};
const deviceZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

/** The member's time zone, or null while the page is built on the server. */
export function useZone() {
  const device = useSyncExternalStore<string | null>(never, deviceZone, () => null);
  const { zone } = settingsStore.use();
  return device === null ? null : zone || device;
}
