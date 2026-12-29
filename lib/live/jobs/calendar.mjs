import { fetchJson, readCacheFile, writeCacheFile } from "./util.mjs";

const FEEDS = [
  { url: "https://nfs.faireconomy.media/ff_calendar_thisweek.json", required: true },
  { url: "https://nfs.faireconomy.media/ff_calendar_nextweek.json", required: false },
];

const ALLOWED_CURRENCIES = new Set(["USD", "EUR", "GBP", "JPY", "CNY", "AUD", "NZD", "CAD"]);
const IMPACT_MAP = { Low: 1, Medium: 2, High: 3 };

function slug(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

function normalizeEvents(rawItems) {
  const byId = new Map();
  for (const item of rawItems) {
    if (!item || typeof item !== "object") continue;
    const currency = String(item.country ?? "").toUpperCase();
    if (!ALLOWED_CURRENCIES.has(currency)) continue;
    const impact = IMPACT_MAP[item.impact];
    if (!impact) continue; // skip Holiday / Non-Economic
    const at = Date.parse(String(item.date ?? ""));
    if (!Number.isFinite(at)) continue;
    const title = String(item.title ?? "").trim();
    if (!title) continue;

    const id = `${at}-${currency}-${slug(title)}`;
    byId.set(id, {
      id,
      at,
      currency,
      title,
      impact,
      forecast: String(item.forecast ?? "").trim(),
      previous: String(item.previous ?? "").trim(),
      actual: String(item.actual ?? "").trim(),
    });
  }
  return [...byId.values()].sort((a, b) => a.at - b.at || b.impact - a.impact);
}

export async function runCalendarJob() {
  const collected = [];
  const loadedFeeds = [];

  for (const feed of FEEDS) {
    try {
      const data = await fetchJson(feed.url, { timeoutMs: 15_000 });
      if (Array.isArray(data)) {
        collected.push(...data);
        loadedFeeds.push(feed.url);
      } else if (feed.required) {
        throw new Error(`Unexpected response format from ${feed.url}`);
      }
    } catch (err) {
      if (feed.required) throw err;
    }
  }

  const fresh = normalizeEvents(collected);
  if (!fresh.length) {
    throw new Error("Calendar feed returned 0 matching currency events; keeping previous cache.");
  }

  // Merge still-recent events from previous cache (last 36h) only if they aren't in the fresh week
  // so transitions across Sunday week-rollover never leave gaps.
  const prev = await readCacheFile("calendar");
  const cutoff = Date.now() - 36 * 3600_000;
  const merged = new Map();
  if (Array.isArray(prev?.events)) {
    for (const e of prev.events) {
      if (typeof e?.at === "number" && e.at >= cutoff && typeof e?.id === "string") {
        merged.set(e.id, e);
      }
    }
  }
  // Actual figures come from a second feed (actuals.mjs). A refresh of the week must not wipe them.
  const known = new Map((Array.isArray(prev?.events) ? prev.events : []).filter((e) => e?.actual).map((e) => [e.id, e.actual]));
  for (const e of fresh) {
    merged.set(e.id, e.actual ? e : { ...e, actual: known.get(e.id) ?? "" });
  }

  const events = [...merged.values()].sort((a, b) => a.at - b.at || b.impact - a.impact);
  const payload = {
    source: "Forex Factory (FairEconomy)",
    feeds: loadedFeeds,
    updatedAt: Date.now(),
    count: events.length,
    events,
  };

  const file = await writeCacheFile("calendar", payload);
  return { ok: true, file, count: events.length, updatedAt: payload.updatedAt };
}
