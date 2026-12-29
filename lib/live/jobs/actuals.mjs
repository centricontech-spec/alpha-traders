// Forex Factory's free file has no "Actual" column. Myfxbook's public calendar feed has one, for the current day.
// The two name their events differently, so a figure is filled in only when one release clearly matches.
// A blank is better than another release's number.

import { cachePath, fetchText, readCacheFile, writeCacheFile } from "./util.mjs";

const FEED = "https://www.myfxbook.com/rss/forex-economic-calendar-events";
const HOURS_TO_KEEP_LOOKING = 6;

/** Forex Factory files news by currency, Myfxbook by country */
const COUNTRIES = {
  USD: ["United States"],
  EUR: ["Euro Area", "European Union", "Germany", "France", "Italy", "Spain"],
  GBP: ["United Kingdom"],
  JPY: ["Japan"],
  CNY: ["China"],
  AUD: ["Australia"],
  NZD: ["New Zealand"],
  CAD: ["Canada"],
};
const EURO_COUNTRY = { german: "Germany", french: "France", italian: "Italy", spanish: "Spain" };

/** One name for releases the two call differently. Applied to both sides, in this order. */
const SAME = [
  [/\bm\/m\b/g, "mom"],
  [/\by\/y\b/g, "yoy"],
  [/\bq\/q\b/g, "qoq"],
  [/non[- ]?farm/g, "nonfarm"],
  [/\bu-6\b/g, "u6"],
  [/adp nonfarm employment change/g, "adp employment change"],
  [/nonfarm employment change/g, "nonfarm payrolls"],
  [/\bunemployment claims\b/g, "initial jobless claims"],
  [/balance of trade/g, "trade balance"],
  [/\b(federal funds rate|official bank rate|main refinancing rate|(boj )?policy rate|cash rate|overnight rate)\b/g, "interest rate decision"],
  [/\b(fed|boe|ecb|boj|rba|boc) interest rate decision\b/g, "interest rate decision"],
  [/\bcore retail sales\b/g, "retail sales ex autos"],
  [/\bcore durable goods orders\b/g, "durable goods orders ex transportation"],
  [/\bex transp\b/g, "ex transportation"],
  [/\bcpi\b/g, "inflation rate"],
  [/\bgdp( growth)?( rate)?\b/g, "gdp growth"],
  [/\buom\b/g, "michigan"],
  [/\bphilly\b/g, "philadelphia"],
  [/crude oil (inventories|stocks change)/g, "crude oil stocks"],
];
const IGNORED = new Set(["flash", "prelim", "preliminary", "final", "advance", "adv", "the", "of", "s", "p", "global", "eia", "german", "french", "italian", "spanish"]);

/** Words that turn one release into another. Both names must have the same ones. */
const KINDS = ["mom", "yoy", "qoq", "core", "ex", "trimmed", "median", "common", "mean", "adp", "ism", "continuing", "u6", "private", "manufacturing", "services", "composite", "construction"];

function words(title) {
  let text = title.toLowerCase();
  for (const [from, to] of SAME) text = text.replace(from, to);
  const list = text.split(/[^a-z0-9]+/).filter((w) => w && !IGNORED.has(w));
  const set = new Set(list);
  return { set, kind: KINDS.filter((k) => set.has(k)).join() };
}

/** "$-149.68B" and "-149.68B" are the same figure */
const figure = (value) =>
  String(value ?? "")
    .replace(/[\s,$€£¥]/g, "")
    .replace(/^[A-Z]{1,3}(?=-?\d)/i, "")
    .slice(0, 16);
const unit = (value) => figure(value).replace(/^[<>]?[-+]?[\d.]+/, "");
const agree = (a, b) => Boolean(figure(a) && figure(b)) && unit(a) === unit(b) && parseFloat(figure(a)) === parseFloat(figure(b));

const decode = (text) =>
  text
    .replace(/&#60;|&lt;/g, "<")
    .replace(/&#62;|&gt;/g, ">")
    .replace(/&#34;|&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&");

/** Each item holds a small table: time left, impact, previous, consensus, actual. */
export function parseFeed(xml) {
  return xml
    .split("<item>")
    .slice(1)
    .map((block) => {
      const title = decode(block.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "").trim();
      const at = Date.parse(block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? "");
      const table = decode(block.match(/<description>([\s\S]*?)<\/description>/)?.[1] ?? "");
      const cells = [...table.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1].replace(/<[^>]*>/g, "").trim());
      return { title, at, previous: cells[2] ?? "", consensus: cells[3] ?? "", actual: cells[4] ?? "" };
    })
    .filter((item) => item.title && Number.isFinite(item.at) && !item.title.includes("Myfxbook"));
}

/** The feed's actual figure for one event, or "" when no release clearly matches. */
export function actualFor(event, items) {
  const first = event.title.split(" ")[0].toLowerCase();
  const countries = event.currency === "EUR" && EURO_COUNTRY[first] ? [EURO_COUNTRY[first]] : (COUNTRIES[event.currency] ?? []);
  const mine = words(event.title);
  const known = event.forecast || event.previous;

  const scored = [];
  for (const item of items) {
    if (Math.abs(item.at - event.at) > 120_000 || !figure(item.actual)) continue;
    const country = countries.find((c) => item.title.startsWith(`${c} `));
    if (!country) continue;
    const theirs = words(item.title.slice(country.length));
    if (theirs.kind !== mine.kind) continue;
    if (known && unit(known) !== unit(item.actual)) continue;
    const shared = [...mine.set].filter((w) => theirs.set.has(w)).length;
    const alike = shared / (mine.set.size + theirs.set.size - shared);
    const score = alike + (agree(event.previous, item.previous) ? 0.4 : 0) + (agree(event.forecast, item.consensus) ? 0.4 : 0);
    if (alike >= 0.5 && score >= 0.9) scored.push({ score, actual: figure(item.actual) });
  }

  scored.sort((a, b) => b.score - a.score);
  if (!scored.length || (scored[1] && scored[0].score - scored[1].score < 0.15)) return "";
  return scored[0].actual;
}

export async function runActualsJob() {
  const cache = await readCacheFile("calendar");
  const now = Date.now();
  const waiting = (Array.isArray(cache?.events) ? cache.events : []).filter(
    (e) => !e.actual && (e.forecast || e.previous) && e.at <= now && e.at > now - HOURS_TO_KEEP_LOOKING * 3_600_000,
  );
  // Nothing released that still needs its figure, so the feed is left alone
  if (!waiting.length) return { ok: true, file: cachePath("calendar"), count: 0 };

  const items = parseFeed(await fetchText(FEED, { timeoutMs: 15_000, headers: { Accept: "application/rss+xml, text/xml" } }));
  if (!items.length) throw new Error("The Myfxbook calendar feed had no events in it.");

  let count = 0;
  for (const event of waiting) {
    const actual = actualFor(event, items);
    if (!actual) continue;
    event.actual = actual;
    count += 1;
  }
  // updatedAt stays as it was: it says how old the week's list is
  const file = count ? await writeCacheFile("calendar", { ...cache, actualsAt: now }) : cachePath("calendar");
  return { ok: true, file, count };
}
