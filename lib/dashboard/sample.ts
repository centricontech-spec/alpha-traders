import { pairById, pairs, type PairId, type TimeframeId } from "./pairs";
import { closedReason, shownDay, tradingDayAt, tradingWeek, type TradingDay } from "./sessions";
import { addDays, atWallTime, weekday, type DayDate } from "./time";

// Sample data. Every tile that uses it says "Sample" on the page.
// Each block names what replaces it, so this file can be deleted once the real sources are connected.

/** Replaced by: TradingView widgets. Levels are close to where the pairs traded on 21 December 2026. */
export const sampleQuotes: Record<PairId, { price: number; change: number }> = {
  XAUUSD: { price: 3641.8, change: -0.42 },
  EURUSD: { price: 1.0702, change: 0.08 },
  GBPUSD: { price: 1.2768, change: -0.17 },
  USDCAD: { price: 1.4357, change: 0.1 },
  AUDUSD: { price: 0.6511, change: -0.04 },
  NZDUSD: { price: 0.5384, change: 0.12 },
  XAGUSD: { price: 41.864, change: -1.77 },
  USOIL: { price: 80.34, change: -0.35 },
  BTCUSD: { price: 48640, change: -1.24 },
  ETHUSD: { price: 1553.1, change: -1.56 },
  SPX: { price: 7421.3, change: -0.09 },
  NASDAQ: { price: 27900.2, change: -0.28 },
  NVDA: { price: 141.89, change: 0.04 },
  TSLA: { price: 384.27, change: -2.35 },
  AVGO: { price: 401.08, change: 0.68 },
  SPUS: { price: 54.92, change: -0.23 },
};

/** Replaced by: TradingView technical analysis widget. How many of the 26 indicators say what. */
type Votes = Record<TimeframeId, [sell: number, neutral: number, buy: number]>;
const mixed: Votes = { "1H": [8, 10, 8], "4H": [10, 9, 7], "1D": [11, 9, 6] };

export const sampleVotes: Record<PairId, Votes> = {
  ...(Object.fromEntries(pairs.map((p) => [p.id, mixed])) as Record<PairId, Votes>),
  XAUUSD: { "1H": [7, 10, 9], "4H": [13, 9, 4], "1D": [16, 8, 2] },
  EURUSD: { "1H": [5, 9, 12], "4H": [9, 10, 7], "1D": [15, 9, 2] },
  GBPUSD: { "1H": [10, 9, 7], "4H": [14, 8, 4], "1D": [17, 8, 1] },
};

export type Verdict = "Strong sell" | "Sell" | "Neutral" | "Buy" | "Strong buy";

export function verdict([sell, neutral, buy]: [number, number, number]): { text: Verdict; score: number } {
  const score = (buy - sell) / (sell + neutral + buy);
  const text =
    score > 0.5 ? "Strong buy" : score > 0.1 ? "Buy" : score < -0.5 ? "Strong sell" : score < -0.1 ? "Sell" : "Neutral";
  return { text, score };
}

/** Replaced by: Myfxbook community outlook. Share of retail traders who are long. */
export const sampleLong: Partial<Record<PairId, number>> = { XAUUSD: 68, EURUSD: 57, GBPUSD: 61 };

/** Replaced by: CME FedWatch. Chance of each result at the next meetings, in percent. */
export const sampleFedOdds = [
  { cut: 3, hold: 71, raise: 26 },
  { cut: 5, hold: 52, raise: 43 },
  { cut: 9, hold: 47, raise: 44 },
];

// ---------------------------------------------------------------- candles

export type Candle = { t: number; o: number; h: number; l: number; c: number };

function seeded(seed: string) {
  let s = 2166136261;
  for (const ch of seed) s = Math.imul(s ^ ch.charCodeAt(0), 16777619);
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const isOpen = (t: number) => !closedReason(tradingDayAt(t).date);

/** Opening times of the last `count` candles, leaving out weekends and holidays. */
function candleTimes(minutes: number, now: number, count: number) {
  const times: number[] = [];
  if (minutes >= 1440) {
    let date: DayDate = tradingDayAt(now).date;
    while (times.length < count) {
      if (!closedReason(date)) times.push(atWallTime(addDays(date, -1), 17, 0, "America/New_York"));
      date = addDays(date, -1);
    }
  } else {
    const step = minutes * 60_000;
    let t = Math.floor(now / step) * step;
    while (times.length < count) {
      if (isOpen(t)) times.push(t);
      t -= step;
    }
  }
  return times.reverse();
}

// How far a pair usually moves in one hour, as a share of its price
const pace: Partial<Record<PairId, number>> = { XAUUSD: 0.0021, EURUSD: 0.0008, GBPUSD: 0.0009, USDCAD: 0.0008, AUDUSD: 0.0009, NZDUSD: 0.0009, BTCUSD: 0.006, ETHUSD: 0.008 };
const cache = new Map<string, Candle[]>();

export function sampleCandles(pair: PairId, timeframe: TimeframeId, minutes: number, now: number, count = 110) {
  const times = candleTimes(minutes, now, count);
  const key = `${pair}${timeframe}${count}${times[0]}`;
  const kept = cache.get(key);
  if (kept) return kept;

  const random = seeded(`${pair}-${timeframe}-9`);
  const unit = (pace[pair] ?? 0.003) * Math.pow(minutes / 60, 0.4);
  let level = 0;
  let push = 0;
  let heat = 1;
  const raw = times.map((t, i) => {
    push = push * 0.88 + (random() - 0.5) * 0.55;
    heat = Math.max(0.55, Math.min(1.9, heat * 0.9 + random() * 0.24 - 0.01));
    const lean = Math.sin(i / 15 + pair.length + minutes) * 0.22 - 0.05;
    const o = level;
    const c = o + (push + lean + (random() - 0.5) * 1.1) * heat;
    const h = Math.max(o, c) + random() * 0.75 * heat;
    const l = Math.min(o, c) - random() * 0.75 * heat;
    level = c;
    return { t, o, h, l, c };
  });
  const quote = sampleQuotes[pair].price;
  const digits = 10 ** Math.max(1, pairById(pair).digits);
  const at = (v: number) => Math.round(quote * (1 + (v - level) * unit) * digits) / digits;
  const candles = raw.map((k) => ({ t: k.t, o: at(k.o), h: at(k.h), l: at(k.l), c: at(k.c) }));
  if (cache.size > 40) cache.clear();
  cache.set(key, candles);
  return candles;
}

/** A falling market with two lower highs, drawn to match `exampleReading` below. */
export function exampleCandles(now: number): Candle[] {
  const turns = [3838, 3856, 3772, 3806, 3712, 3738, 3664, 3690, 3633, 3661, 3632, 3652, 3641.8];
  const each = 6;
  const random = seeded("example");
  const path: number[] = [];
  for (let i = 0; i < turns.length - 1; i++) {
    for (let k = 0; k < each; k++) path.push(turns[i] + ((turns[i + 1] - turns[i]) * k) / each + (k ? (random() - 0.5) * 12 : 0));
  }
  path.push(turns[turns.length - 1]);
  const times = candleTimes(240, now, path.length - 1);
  return times.map((t, i) => {
    const o = path[i];
    const c = path[i + 1];
    return { t, o, c, h: Math.max(o, c) + random() * 8, l: Math.min(o, c) - random() * 8 };
  });
}

// ---------------------------------------------------------------- calendar

export type Impact = 1 | 2 | 3;
export type Currency = "USD" | "EUR" | "GBP" | "JPY" | "CNY" | "AUD" | "NZD" | "CAD";
export type NewsEvent = {
  id: string;
  at: number;
  currency: Currency;
  title: string;
  impact: Impact;
  forecast: string;
  previous: string;
  actual: string;
};

type Row = [Currency, string, Impact, zone: string, time: string, forecast: string, previous: string, actual: string];

/** Replaced by: TradingView economic calendar, or a calendar feed. A typical week, Monday to Friday. */
const typicalWeek: Row[][] = [
  [
    ["JPY", "Japan retail sales", 1, "Asia/Tokyo", "08:50", "1.4%", "1.7%", "1.2%"],
    ["EUR", "Germany factory orders", 2, "Europe/Berlin", "08:00", "0.6%", "-0.4%", "0.9%"],
    ["USD", "Dallas Fed manufacturing index", 1, "America/New_York", "10:30", "-4.0", "-6.5", "-3.8"],
  ],
  [
    ["GBP", "UK house prices", 1, "Europe/London", "07:00", "0.2%", "0.3%", "0.1%"],
    ["EUR", "Spain inflation, first estimate", 2, "Europe/Madrid", "09:00", "2.9%", "3.0%", "2.9%"],
    ["USD", "US consumer confidence", 3, "America/New_York", "10:00", "101.5", "99.8", "102.1"],
    ["USD", "US job openings", 2, "America/New_York", "10:00", "7.30M", "7.24M", "7.26M"],
  ],
  [
    ["CNY", "China manufacturing survey", 2, "Asia/Shanghai", "09:30", "50.1", "49.9", "50.2"],
    ["EUR", "Germany unemployment change", 2, "Europe/Berlin", "09:55", "8K", "11K", "6K"],
    ["USD", "US private payrolls", 3, "America/New_York", "08:15", "120K", "98K", "134K"],
    ["USD", "US crude oil stocks", 1, "America/New_York", "10:30", "-1.6M", "-2.1M", "-0.9M"],
    ["USD", "Fed meeting minutes", 3, "America/New_York", "14:00", "", "", ""],
  ],
  [
    ["GBP", "UK services survey, final", 2, "Europe/London", "09:30", "51.8", "51.7", "51.9"],
    ["USD", "US jobless claims", 3, "America/New_York", "08:30", "224K", "219K", "221K"],
    ["USD", "US services survey (ISM)", 3, "America/New_York", "10:00", "52.6", "52.1", "53.0"],
  ],
  [
    ["GBP", "UK retail sales", 2, "Europe/London", "07:00", "0.4%", "-0.2%", "0.3%"],
    ["EUR", "Eurozone inflation, first estimate", 3, "Europe/Brussels", "11:00", "2.6%", "2.7%", "2.6%"],
    ["USD", "US jobs report", 3, "America/New_York", "08:30", "110K", "92K", "118K"],
    ["USD", "US consumer sentiment", 2, "America/New_York", "10:00", "71.0", "69.4", "70.6"],
  ],
];

export function sampleEvents(day: TradingDay): NewsEvent[] {
  if (closedReason(day.date)) return [];
  const rows = typicalWeek[weekday(day.date) - 1] ?? [];
  return rows
    .map(([currency, title, impact, zone, time, forecast, previous, actual], i) => {
      const [h, m] = time.split(":").map(Number);
      const at = atWallTime(day.date, h, m, zone);
      return { id: `${day.date.y}-${day.date.m}-${day.date.d}-${i}`, at, currency, title, impact, forecast, previous, actual };
    })
    .sort((a, b) => a.at - b.at);
}

/** What is still to come, this week and the next. */
export function nextEvents(now: number): NewsEvent[] {
  const week = (at: number) => tradingWeek(shownDay(at).day).flatMap(sampleEvents);
  return [...week(now), ...week(now + 7 * 86_400_000)].filter((e) => e.at > now);
}

// ---------------------------------------------------------------- headlines

export type Headline = {
  id: string;
  /** Date it was published, YYYY-MM-DD */
  date: string;
  title: string;
  summary: string;
  source: string;
  href: string;
  about: Currency | "XAU";
};

/** Replaced by: the Discord news bot. These are real headlines from December 2026, linked to their source. */
export const recentHeadlines: Headline[] = [
  {
    id: "euro",
    date: "2026-12-22",
    title: "Euro barely moves ahead of US inflation and Christmas",
    summary: "EUR/USD is near 1.0700, down from just above 1.1250 on 10 November.",
    source: "FXStreet",
    href: "https://www.fxstreet.com/news/euro-barely-moves-ahead-of-us-inflation-and-christmas-202612222225",
    about: "EUR",
  },
  {
    id: "gold",
    date: "2026-12-21",
    title: "Gold outlook: XAU/USD stays under pressure as the dollar extends its winning streak",
    summary: "Gold holds near $3,640. The article marks support at $3,630 and first resistance at $3,740.",
    source: "FOREX.com",
    href: "https://www.forex.com/en-au/news-and-analysis/gold-outlook-xau-usd-stays-under-pressure-as-the-dollar-extends-its-winning-streak/",
    about: "XAU",
  },
  {
    id: "pound",
    date: "2026-12-20",
    title: "Pairs in Focus: Dollar Extends Gains as Sterling Weakens After BoE Hold",
    summary: "GBP/USD touched 1.2710, its lowest in 20 months, and closed the week near 1.2770.",
    source: "DailyForex",
    href: "https://www.dailyforex.com/forex-technical-analysis/2026/12/21st-to-25th-weekly-pairs-in-focus/252973",
    about: "GBP",
  },
  {
    id: "boe",
    date: "2026-12-17",
    title: "Bank Rate maintained at 4%",
    summary: "The Bank of England voted 5 to 4 to hold. The other four wanted 4.25%.",
    source: "Bank of England",
    href: "https://www.bankofengland.co.uk/monetary-policy-summary-and-minutes/2026/december-2026",
    about: "GBP",
  },
  {
    id: "ecb",
    date: "2026-12-17",
    title: "European Central Bank raises its three key interest rates by 25 basis points",
    summary: "The deposit rate goes to 2.75% from 23 December.",
    source: "European Central Bank",
    href: "https://www.ecb.europa.eu/press/press_conference/visual-mps/2026/html/mopo_statement_explained_december.en.html",
    about: "EUR",
  },
  {
    id: "cpi",
    date: "2026-12-17",
    title: "Consumer prices up 3.7 percent over the year ended November 2026",
    summary: "Without food and energy, US prices rose 2.9 percent.",
    source: "US Bureau of Labor Statistics",
    href: "https://www.bls.gov/opub/ted/2026/consumer-prices-up-3-7-percent-over-the-year-ended-november-2026.htm",
    about: "USD",
  },
  {
    id: "fed",
    date: "2026-12-09",
    title: "Federal Reserve raises its target range to 4 to 4.25 percent",
    summary: "The rise of a quarter point was approved 12 to 0.",
    source: "Federal Reserve",
    href: "https://www.federalreserve.gov/newsevents/pressreleases/monetary20261209a.htm",
    about: "USD",
  },
];

// ---------------------------------------------------------------- chart analyzer

export type ChartReading = {
  pair: string;
  timeframe: string;
  bias: "Bullish" | "Bearish" | "Unclear";
  sure: "Low" | "Medium" | "High";
  why: string[];
  levels: { price: string; name: string; note: string }[];
  changes: string;
};

/** Replaced by: the answer of the AI. Shown as an example, never as a reading of the member's own chart. */
export const exampleReading: ChartReading = {
  pair: "XAU/USD",
  timeframe: "4 hours",
  bias: "Bearish",
  sure: "Medium",
  why: [
    "Price keeps making lower highs, so sellers are still in control on this timeframe.",
    "The last bounce stopped under the level that used to hold as support.",
    "Candles are getting smaller near the low, so the move down is losing speed.",
  ],
  levels: [
    { price: "3,740", name: "First resistance", note: "The bounce has to clear this" },
    { price: "3,630", name: "Support", note: "Tested more than once" },
    { price: "3,500", name: "Next support", note: "If 3,630 breaks" },
  ],
  changes: "A 4 hour close above 3,740 would cancel this view.",
};
