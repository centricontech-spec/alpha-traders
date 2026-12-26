import { curriculum } from "@/lib/content";

// The lessons are edited in the admin panel. Until the database holds them they follow
// `curriculum` in lib/content.ts, which is still a placeholder.
// PLACEHOLDER: which modules are open to everyone. Confirm with Junaid.
const openModules = 2;

export type Lesson = { id: string; title: string; video: string };
export type Module = { id: string; title: string; body: string; prime: boolean; lessons: Lesson[] };

export const staticModules: Module[] = curriculum.map((m, i) => ({
  id: `m${i + 1}`,
  title: m.title,
  body: m.body,
  prime: i >= openModules,
  lessons: Array.from({ length: m.lessons }, (_, n) => ({ id: `m${i + 1}-${n + 1}`, title: `Lesson ${n + 1}`, video: "" })),
}));
