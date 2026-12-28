import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import fs from "node:fs";
import path from "node:path";
import { curriculum } from "@/lib/content";
import { checksPerDay, mentorshipPrice, primePrice } from "@/lib/dashboard/config";
import { faq as staticFaq, type Answer } from "@/lib/dashboard/faq";
import { staticModules, type Module } from "@/lib/dashboard/modules";
import type { Headline } from "@/lib/dashboard/sample";
import { legalDocs, type LegalDoc } from "@/lib/legal";
import { accountsOn, one, rows, transaction } from "./db";
import { textToDoc } from "./legal-text";

// What the Owner and admins edit. Until the database holds it, the files in lib/ are used.

/** Every cached reader carries this tag, so one call after an edit refreshes them all. */
export const CONTENT = "content";

export type Settings = {
  primePrice: string | null;
  mentorshipPrice: string | null;
  checks: { free: number; prime: number };
  currency: string;
};

export async function readSetting<T>(name: string): Promise<T | null> {
  if (!accountsOn()) return null;
  const row = await one<{ value: string }>("SELECT value FROM settings WHERE name = ?", [name]);
  return row ? (JSON.parse(row.value) as T) : null;
}

export async function getSettings(): Promise<Settings> {
  const saved = await readSetting<Partial<Settings>>("general");
  // A price saved empty before these had a value falls back to it
  return { checks: checksPerDay, currency: "USD", ...saved, primePrice: saved?.primePrice ?? primePrice, mentorshipPrice: saved?.mentorshipPrice ?? mentorshipPrice };
}

const testimonialFiles = () => {
  const dir = path.join(process.cwd(), "public", "testimonials");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => /\.(png|jpe?g|webp|avif|gif)$/i.test(f))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((f) => `/testimonials/${encodeURIComponent(f)}`);
};

export const isSeeded = async () => Boolean(await readSetting("seeded"));

/** Copies the text and pictures from the code into the database, once, so they can be edited. */
export async function seedContent() {
  if (await isSeeded()) return;
  await transaction(async (c) => {
    // The primary key makes this the lock: only one request gets to copy
    const [first] = await c.execute("INSERT IGNORE INTO settings (name, value) VALUES ('seeded', 'true')");
    if (!(first as { affectedRows: number }).affectedRows) return;
    for (const [i, m] of staticModules.entries()) {
      const [made] = await c.execute("INSERT INTO modules (title, body, prime, position) VALUES (?, ?, ?, ?)", [m.title, m.body, m.prime, i]);
      const moduleId = (made as { insertId: number }).insertId;
      for (const [n, l] of m.lessons.entries()) {
        await c.execute("INSERT INTO lessons (module_id, title, position) VALUES (?, ?, ?)", [moduleId, l.title, n]);
      }
    }
    for (const [i, a] of staticFaq.entries()) {
      await c.execute("INSERT INTO faq (question, answer, words, link_name, link_href, position) VALUES (?, ?, ?, ?, ?, ?)", [
        a.question,
        a.answer,
        a.words.join(" "),
        a.link?.name ?? "",
        a.link?.href ?? "",
        i,
      ]);
    }
    for (const [i, src] of testimonialFiles().entries()) {
      await c.execute("INSERT INTO testimonials (src, position) VALUES (?, ?)", [src, i]);
    }
  });
}

type LessonRow = { id: number; module_id: number; title: string; video_url: string; file: string | null };
type ModuleRow = { id: number; title: string; body: string; prime: number };

/** The lessons as one visitor may see them: videos of locked modules never leave the server. */
export async function getModules(prime: boolean): Promise<Module[]> {
  if (!accountsOn() || !(await isSeeded())) return staticModules;
  const [modules, lessons] = await Promise.all([
    rows<ModuleRow>("SELECT id, title, body, prime FROM modules WHERE published = 1 ORDER BY position, id"),
    rows<LessonRow>(
      "SELECT l.id, l.module_id, l.title, l.video_url, v.file FROM lessons l LEFT JOIN lesson_videos v ON v.lesson_id = l.id ORDER BY l.position, l.id",
    ),
  ]);
  return modules
    .map((m) => ({
      id: `m${m.id}`,
      title: m.title,
      body: m.body,
      prime: Boolean(m.prime),
      lessons: lessons
        .filter((l) => l.module_id === m.id)
        // An uploaded file wins over a link. The part after ? changes when the file does.
        .map((l) => ({
          id: `l${l.id}`,
          title: l.title,
          video: m.prime && !prime ? "" : l.file ? `/api/video/${l.id}?v=${l.file.slice(0, 8)}` : l.video_url,
        })),
    }))
    .filter((m) => m.lessons.length > 0);
}

type FaqRow = { id: number; question: string; answer: string; words: string; link_name: string; link_href: string };

export async function getFaq(): Promise<Answer[]> {
  if (!accountsOn() || !(await isSeeded())) return staticFaq;
  const list = await rows<FaqRow>("SELECT * FROM faq ORDER BY position, id");
  return list.map((f) => ({
    id: String(f.id),
    question: f.question,
    answer: f.answer,
    words: f.words.toLowerCase().split(/[\s,]+/).filter(Boolean),
    link: f.link_href ? { name: f.link_name || "Read more", href: f.link_href } : undefined,
  }));
}

type HeadlineRow = { id: number; day: string; title: string; summary: string; source: string; href: string; about: string };

/** null means none were written yet, so the screens show their sample ones. */
export async function getHeadlines(): Promise<Headline[] | null> {
  if (!accountsOn()) return null;
  const list = await rows<HeadlineRow>("SELECT * FROM headlines ORDER BY day DESC, id DESC LIMIT 40");
  if (!list.length) return null;
  return list.map((h) => ({
    id: String(h.id),
    date: h.day,
    title: h.title,
    summary: h.summary,
    source: h.source,
    href: h.href,
    about: h.about as Headline["about"],
  }));
}

// The public pages. Cached, and refreshed when an admin saves. A database problem falls back to the files.

export async function publicCurriculum() {
  "use cache";
  cacheTag(CONTENT);
  cacheLife("minutes");
  try {
    if (accountsOn() && (await isSeeded())) {
      return (await getModules(false)).map((m) => ({ title: m.title, body: m.body, lessons: m.lessons.length }));
    }
  } catch (error) {
    console.error("Could not read the lessons", error);
  }
  return curriculum;
}

export async function publicTestimonials(): Promise<string[]> {
  "use cache";
  cacheTag(CONTENT);
  cacheLife("minutes");
  try {
    if (accountsOn() && (await isSeeded())) {
      const list = await rows<{ src: string }>("SELECT src FROM testimonials WHERE visible = 1 ORDER BY position, id");
      return list.map((t) => t.src);
    }
  } catch (error) {
    console.error("Could not read the testimonials", error);
  }
  return testimonialFiles();
}

export async function publicLegal(slug: string): Promise<LegalDoc> {
  "use cache";
  cacheTag(CONTENT);
  cacheLife("minutes");
  const original = legalDocs.find((d) => d.slug === slug)!;
  try {
    const saved = await readSetting<{ text: string; effective: string }>(`legal:${slug}`);
    if (saved) return { ...original, effective: saved.effective, ...textToDoc(saved.text) };
  } catch (error) {
    console.error("Could not read the policy", error);
  }
  return original;
}
