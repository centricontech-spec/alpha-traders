"use client";

import { useSyncExternalStore } from "react";

// A small value kept in this browser (localStorage). Used until accounts and the database are ready.
// Reading or writing can fail in private windows, so every step falls back to memory.
// Pass null as the key for a value that should only live until the page is closed.
export function createStore<T>(key: string | null, initial: T) {
  let value = initial;
  let loaded = false;
  const listeners = new Set<() => void>();

  const read = () => {
    if (!loaded && key) {
      loaded = true;
      try {
        const saved = localStorage.getItem(key);
        if (saved) value = JSON.parse(saved) as T;
      } catch {}
    }
    return value;
  };

  const set = (next: T | ((current: T) => T)) => {
    value = typeof next === "function" ? (next as (current: T) => T)(read()) : next;
    try {
      if (key) localStorage.setItem(key, JSON.stringify(value));
    } catch {}
    listeners.forEach((l) => l());
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    const onStorage = (e: StorageEvent) => {
      if (!key || e.key !== key) return;
      loaded = false;
      listener();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  };

  return { set, use: () => useSyncExternalStore(subscribe, read, () => initial) };
}
