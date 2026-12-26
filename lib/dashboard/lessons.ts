import type { Module } from "./modules";
import { createStore } from "./store";

/** Finished lessons, by lesson id. Kept in this browser, separately for each account. */
export const lessonsStore = createStore<string[]>("ef-lessons", []);

/** The first lesson not finished yet, or the last one. null when there are no lessons. */
export function nextLesson(modules: Module[], done: string[]) {
  const all = modules.flatMap((m) =>
    m.lessons.map((l, i) => ({ id: l.id, module: m.title, number: i + 1, of: m.lessons.length, prime: m.prime })),
  );
  return all.find((l) => !done.includes(l.id)) ?? all.at(-1) ?? null;
}

export function progress(modules: Module[], done: string[]) {
  const ids = modules.flatMap((m) => m.lessons.map((l) => l.id));
  return { finished: ids.filter((id) => done.includes(id)).length, total: ids.length };
}
