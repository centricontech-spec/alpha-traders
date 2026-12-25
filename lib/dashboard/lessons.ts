import { curriculum } from "@/lib/content";
import { createStore } from "./store";

// The lessons follow `curriculum` in lib/content.ts, which is still a placeholder.
// PLACEHOLDER: which modules are open to everyone. Confirm with Junaid.
const openModules = 2;

export const modules = curriculum.map((m, i) => ({ ...m, id: `m${i + 1}`, prime: i >= openModules }));

export type Module = (typeof modules)[number];

/** Finished lessons, as "m1-3" for module 1, lesson 3. Kept in this browser until accounts exist. */
export const lessonsStore = createStore<string[]>("ef-lessons", []);

export const lessonId = (m: Module, number: number) => `${m.id}-${number}`;

export function nextLesson(done: string[]) {
  for (const m of modules) {
    for (let n = 1; n <= m.lessons; n++) {
      if (!done.includes(lessonId(m, n))) return { id: lessonId(m, n), module: m.title, number: n, of: m.lessons, prime: m.prime };
    }
  }
  const last = modules[modules.length - 1];
  return { id: lessonId(last, last.lessons), module: last.title, number: last.lessons, of: last.lessons, prime: last.prime };
}

export function progress(done: string[]) {
  const total = modules.reduce((sum, m) => sum + m.lessons, 0);
  return { finished: Math.min(done.length, total), total };
}
