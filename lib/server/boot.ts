import mysql from "mysql2/promise";
import { runJobByName } from "@/lib/live/jobs/index.mjs";
import { readCacheFile } from "@/lib/live/jobs/util.mjs";
import { saveOwner } from "./owner.mjs";
import { schema } from "./schema.mjs";

// Run once when the server starts, so hosting without a terminal or cron jobs needs no extra steps.

/** Creates any missing tables, and the Owner named in the environment while there is none. */
async function prepareDatabase(attempt = 1) {
  try {
    const db = await mysql.createConnection({ uri: process.env.DATABASE_URL, multipleStatements: true });
    try {
      await db.query(schema);
      const email = process.env.OWNER_EMAIL?.trim().toLowerCase();
      const password = process.env.OWNER_PASSWORD;
      if (!email || !password) return;
      const [owners] = await db.query("SELECT id FROM users WHERE role = 'owner' LIMIT 1");
      // OWNER_RESET=1 is the way back in after a lost password or phone. Remove it afterwards.
      if ((owners as unknown[]).length && process.env.OWNER_RESET !== "1") return;
      if (password.length < 12) {
        console.error("[start] OWNER_PASSWORD needs at least 12 characters. No Owner was created.");
        return;
      }
      await saveOwner(db, { email, name: process.env.OWNER_NAME?.trim() || "Owner", password });
      console.log("[start] The Owner account is ready.");
    } finally {
      await db.end();
    }
  } catch (error) {
    console.error("[start] The database is not ready:", error instanceof Error ? error.message : error);
    if (attempt < 10) setTimeout(() => void prepareDatabase(attempt + 1), 30_000).unref();
  }
}

const MINUTE = 60_000;
// fed comes before fedwatch, which reads its result. Myfxbook allows 100 calls a day.
const JOBS = [
  { name: "calendar", every: 60 * MINUTE },
  { name: "fed", every: 360 * MINUTE },
  { name: "fedwatch", every: 30 * MINUTE },
  { name: "sentiment", every: 30 * MINUTE },
];

/** Keeps the live data fresh from inside the site. */
function keepLiveData() {
  const tried = new Map<string, number>();
  let busy = false;
  const tick = async () => {
    if (busy) return;
    busy = true;
    for (const job of JOBS) {
      // Judged by the age of the saved file too, so restarts do not use up the daily allowance
      const saved = (await readCacheFile(job.name)) as { updatedAt?: number } | null;
      const last = Math.max(saved?.updatedAt ?? 0, tried.get(job.name) ?? 0);
      if (Date.now() - last < job.every - MINUTE) continue;
      tried.set(job.name, Date.now());
      try {
        await runJobByName(job.name);
      } catch (error) {
        console.error(`[live] ${job.name} failed:`, error instanceof Error ? error.message : error);
      }
    }
    busy = false;
  };
  void tick();
  setInterval(() => void tick(), 5 * MINUTE).unref();
}

export function boot() {
  if (process.env.DATABASE_URL) void prepareDatabase();
  if (process.env.NODE_ENV === "production" && process.env.LIVE_JOBS !== "0") keepLiveData();
}
