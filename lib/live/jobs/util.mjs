import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import path from "node:path";

let envLoaded = false;

/** Load .env.local and .env for standalone CLI cron scripts without overriding existing env vars. */
export function loadLocalEnv() {
  if (envLoaded) return;
  envLoaded = true;
  for (const filename of [".env.local", ".env"]) {
    try {
      const content = readFileSync(path.join(/*turbopackIgnore: true*/ process.cwd(), filename), "utf8");
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith("#")) continue;
        const eq = line.indexOf("=");
        if (eq <= 0) continue;
        const key = line.slice(0, eq).trim();
        let val = line.slice(eq + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
        }
        if (key && process.env[key] === undefined) {
          process.env[key] = val;
        }
      }
    } catch {
      // file does not exist
    }
  }
}

export function cacheDir() {
  return process.env.CACHE_DIR
    ? path.resolve(process.env.CACHE_DIR)
    : path.join(process.cwd(), "data", "cache");
}

export function cachePath(name) {
  return path.join(cacheDir(), `${name}.json`);
}

export async function readCacheFile(name) {
  try {
    const raw = await readFile(cachePath(name), "utf8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** Atomic write via temp file + rename so concurrent readers never see partial JSON. */
export async function writeCacheFile(name, data) {
  const dir = cacheDir();
  await mkdir(dir, { recursive: true });
  const target = cachePath(name);
  const tmp = `${target}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tmp, JSON.stringify(data, null, 2) + "\n", "utf8");
  await rename(tmp, target);
  return target;
}

export async function fetchText(url, { timeoutMs = 15_000, headers = {} } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; EliteForexHub/1.0; +https://eliteforexhub.com)",
        Accept: "*/*",
        ...headers,
      },
      cache: "no-store",
    });
    const text = await res.text();
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${url}: ${text.slice(0, 140)}`);
    }
    return text;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchJson(url, opts = {}) {
  const text = await fetchText(url, {
    ...opts,
    headers: { Accept: "application/json", ...(opts.headers ?? {}) },
  });
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`Invalid JSON from ${url}: ${text.slice(0, 140)}`);
  }
}

/** Round non-negative weights into integers summing to exactly 100 (largest-remainder method). */
export function normalizePercents(values) {
  const total = values.reduce((a, b) => a + Math.max(0, b), 0);
  if (total <= 0) return values.map(() => 0);
  const exact = values.map((v) => (Math.max(0, v) / total) * 100);
  const floors = exact.map((v) => Math.floor(v));
  let remainder = 100 - floors.reduce((a, b) => a + b, 0);
  const order = exact
    .map((v, i) => ({ i, frac: v - floors[i] }))
    .sort((a, b) => b.frac - a.frac);
  for (let k = 0; k < remainder; k++) {
    floors[order[k % order.length].i] += 1;
  }
  return floors;
}
