"use client";

import { useSyncExternalStore } from "react";
import { createStore } from "./store";

// One shared clock that moves once a minute. It is null while the page is built on the server,
// because the server does not know the member's time or time zone.

const MINUTE = 60_000;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;
let shift = 0;

const tell = () => listeners.forEach((l) => l());
const minuteNow = () => Math.floor((Date.now() + shift) / MINUTE) * MINUTE;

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

/** Preview only: show another moment, such as a busy hour while the real market is closed. */
export const previewMoment = createStore<"now" | "busy">("ef-moment", "now");

export function showMoment(moment: "now" | "busy") {
  previewMoment.set(moment);
  applyMoment(moment);
}

export function applyMoment(moment: "now" | "busy") {
  if (moment === "now") shift = 0;
  else {
    // The next Wednesday at 14:20 in London, when London and New York are both open.
    const d = new Date();
    const ahead = (3 - d.getUTCDay() + 7) % 7 || 7;
    const busy = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + ahead, 14, 20);
    shift = Math.floor((busy - Date.now()) / MINUTE) * MINUTE;
  }
  tell();
}
