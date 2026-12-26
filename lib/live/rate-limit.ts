import crypto from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

type UsageStore = {
  day: string;
  counts: Record<string, number>;
};

function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}

function limitsFile() {
  const dir = process.env.CACHE_DIR
    ? path.resolve(process.env.CACHE_DIR)
    : path.join(process.cwd(), "data", "cache");
  return path.join(dir, "analyzer-limits.json");
}

async function readStore(): Promise<UsageStore> {
  const day = todayUtc();
  try {
    const raw = await readFile(limitsFile(), "utf8");
    const parsed = JSON.parse(raw) as UsageStore;
    if (parsed && parsed.day === day && parsed.counts && typeof parsed.counts === "object") {
      return parsed;
    }
  } catch {
    // fresh store for today
  }
  return { day, counts: {} };
}

async function writeStore(store: UsageStore) {
  const target = limitsFile();
  await mkdir(path.dirname(target), { recursive: true });
  const tmp = `${target}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tmp, JSON.stringify(store, null, 2) + "\n", "utf8");
  await rename(tmp, target);
}

export function clientKeyFromRequest(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = headers.get("x-real-ip")?.trim();
  const ip = forwarded || realIp || "local";
  return crypto.createHash("sha256").update(`ef-analyzer:${ip}`).digest("hex").slice(0, 20);
}

export async function getUsage(clientKey: string, limit: number) {
  const unlimited = process.env.ANALYZER_UNLIMITED === "1";
  const store = await readStore();
  const used = store.counts[clientKey] ?? 0;
  return {
    day: store.day,
    used,
    limit,
    remaining: unlimited ? limit : Math.max(0, limit - used),
    unlimited,
  };
}

export async function consumeUsage(clientKey: string, limit: number) {
  const unlimited = process.env.ANALYZER_UNLIMITED === "1";
  const store = await readStore();
  const used = store.counts[clientKey] ?? 0;

  if (!unlimited && used >= limit) {
    return {
      allowed: false,
      day: store.day,
      used,
      limit,
      remaining: 0,
      unlimited,
    };
  }

  const nextUsed = used + 1;
  store.counts[clientKey] = nextUsed;
  try {
    await writeStore(store);
  } catch {
    // Non-fatal if filesystem is read-only
  }

  return {
    allowed: true,
    day: store.day,
    used: nextUsed,
    limit,
    remaining: unlimited ? limit : Math.max(0, limit - nextUsed),
    unlimited,
  };
}
