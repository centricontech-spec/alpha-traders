"use client";

import { useSyncExternalStore } from "react";

// A small value kept in this browser (localStorage).
// Reading or writing can fail in private windows, so every step falls back to memory.
// Pass null as the key for a value that should only live until the page is closed.

/** Set to the signed-in user's id, so two accounts on one device do not see each other's values. */
let owner = "";
export function setStoreOwner(id: string) {
  owner = id;
}

export function createStore<T>(key: string | null, initial: T, { perUser = true } = {}) {
  let value = initial;
  let loaded: string | null = null;
  const listeners = new Set<() => void>();
  const name = () => (perUser && owner ? `${key}:${owner}` : key!);

  const read = () => {
    if (key && loaded !== name()) {
      loaded = name();
      value = initial;
      try {
        const saved = localStorage.getItem(loaded);
        if (saved) value = JSON.parse(saved) as T;
      } catch {}
    }
    return value;
  };

  const set = (next: T | ((current: T) => T)) => {
    value = typeof next === "function" ? (next as (current: T) => T)(read()) : next;
    try {
      if (key) localStorage.setItem(name(), JSON.stringify(value));
    } catch {}
    listeners.forEach((l) => l());
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    const onStorage = (e: StorageEvent) => {
      if (!key || e.key !== name()) return;
      loaded = null;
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
