"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { LiveDashboardPayload } from "./types";

type Snapshot = {
  status: "loading" | "ready" | "error";
  data: LiveDashboardPayload | null;
};

const REFRESH_MS = 5 * 60_000;
const INITIAL: Snapshot = { status: "loading", data: null };

let state: Snapshot = INITIAL;
let lastFetched = 0;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

async function load(force = false) {
  if (inflight) return inflight;
  if (!force && state.data && Date.now() - lastFetched < REFRESH_MS) return;

  inflight = (async () => {
    try {
      const res = await fetch("/api/live/dashboard", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as LiveDashboardPayload;
      state = { status: "ready", data };
      lastFetched = Date.now();
    } catch {
      if (!state.data) {
        state = { status: "error", data: null };
      }
    } finally {
      inflight = null;
      emit();
    }
  })();

  return inflight;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useLiveDashboard() {
  const snap = useSyncExternalStore(
    subscribe,
    () => state,
    () => INITIAL,
  );

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(true), REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return snap;
}
