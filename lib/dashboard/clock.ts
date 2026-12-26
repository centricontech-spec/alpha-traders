"use client";

import { useSyncExternalStore } from "react";

// One shared clock that moves once a minute. It is null while the page is built on the server,
// because the server does not know the member's time or time zone.

const MINUTE = 60_000;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;

const tell = () => listeners.forEach((l) => l());
const minuteNow = () => Math.floor(Date.now() / MINUTE) * MINUTE;

function schedule() {
  timer = setTimeout(
    () => {
      tell();
      schedule();
    },
    MINUTE - (Date.now() % MINUTE) + 50,
  );
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) schedule();
  const onShow = () => document.visibilityState === "visible" && listener();
  document.addEventListener("visibilitychange", onShow);
  return () => {
    listeners.delete(listener);
    document.removeEventListener("visibilitychange", onShow);
    if (!listeners.size) clearTimeout(timer);
  };
}

/** The current minute, or null before the page is running in the browser. */
export const useNow = () => useSyncExternalStore<number | null>(subscribe, minuteNow, () => null);
