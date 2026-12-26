import { fetchJson, normalizePercents, readCacheFile, writeCacheFile } from "./util.mjs";

const POLYMARKET_FED_URL =
  "https://gamma-api.polymarket.com/events?limit=60&active=true&closed=false&tag_slug=fed-rates";

const MONTH_NAMES = [
  "",
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

// CME 30-Day Fed Funds Futures (ZQ) month codes: Jan=F .. Dec=Z
const ZQ_CODES = ["", "F", "G", "H", "J", "K", "M", "N", "Q", "U", "V", "X", "Z"];

const FALLBACK_MEETINGS = [
  { y: 2027, m: 1, from: 26, to: 27 },
  { y: 2027, m: 3, from: 16, to: 17 },
  { y: 2027, m: 4, from: 27, to: 28 },
  { y: 2027, m: 6, from: 8, to: 9 },
  { y: 2027, m: 7, from: 27, to: 28 },
  { y: 2027, m: 9, from: 14, to: 15 },
];

function meetingDecisionUtc(m) {
  // 2:00 PM Washington time is 19:00 UTC (EST) or 18:00 UTC (EDT); 19:00 UTC is accurate within 1h for future filtering
  return Date.UTC(m.y, m.m - 1, m.to, 19, 0, 0);
}

function parseYesPrice(market) {
  try {
    const prices = typeof market.outcomePrices === "string"
      ? JSON.parse(market.outcomePrices)
      : market.outcomePrices;
    if (Array.isArray(prices) && prices.length > 0) {
      const p = Number(prices[0]);
      if (Number.isFinite(p) && p >= 0 && p <= 1) return p;
    }
  } catch {
    // ignore malformed market
  }
  return 0;
}

function matchPolymarketEvent(events, meeting) {
  const monthName = MONTH_NAMES[meeting.m];
  const titleRe = new RegExp(`^fed\\s+decision\\s+in\\s+${monthName}\\b`, "i");

  for (const ev of events) {
    if (!ev || typeof ev.title !== "string") continue;
    if (!titleRe.test(ev.title.trim())) continue;

    // Verify year via endDate or slug so we never match a wrong year
    const endYear = ev.endDate ? new Date(ev.endDate).getUTCFullYear() : null;
    const slugYearMatch = String(ev.slug ?? "").match(/\b(20\d{2})\b/);
    const slugYear = slugYearMatch ? Number(slugYearMatch[1]) : null;
    if (endYear && Math.abs(endYear - meeting.y) > 0 && slugYear !== meeting.y) continue;

    const markets = Array.isArray(ev.markets) ? ev.markets : [];
    let cut = 0;
    let hold = 0;
    let raise = 0;
    let matchedOutcomes = 0;

    for (const mkt of markets) {
      const label = String(mkt.groupItemTitle ?? mkt.question ?? "").toLowerCase();
      const prob = parseYesPrice(mkt);
      if (/decrease|cut|lower/.test(label)) {
        cut += prob;
        matchedOutcomes++;
      } else if (/no change|hold|unchanged|same/.test(label)) {
        hold += prob;
        matchedOutcomes++;
      } else if (/increase|hike|raise/.test(label)) {
        raise += prob;
        matchedOutcomes++;
      }
    }

    if (matchedOutcomes >= 2 && cut + hold + raise > 0.2) {
      const [cutPct, holdPct, raisePct] = normalizePercents([cut, hold, raise]);
      return {
        cut: cutPct,
        hold: holdPct,
        raise: raisePct,
        source: "Polymarket",
        url: ev.slug ? `https://polymarket.com/event/${ev.slug}` : undefined,
      };
    }
  }
  return null;
}

async function fetchZqImpliedRate(year, month) {
  const yy = String(year).slice(-2);
  const symbol = `ZQ${ZQ_CODES[month]}${yy}.CBT`;
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d&range=5d`;
  const json = await fetchJson(url, { timeoutMs: 10_000 });
  const price = json?.chart?.result?.[0]?.meta?.regularMarketPrice;
  if (typeof price !== "number" || !Number.isFinite(price)) {
    throw new Error(`No regularMarketPrice for ${symbol}`);
  }
  return 100 - price;
}

function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Compute CME Fed Funds Futures implied cut/hold/raise probabilities for a meeting.
 * Uses the standard CME day-weighted monthly average formula.
 */
async function computeZqOdds(meeting, baselineRate) {
  const rMonth = await fetchZqImpliedRate(meeting.y, meeting.m);
  const totalDays = daysInMonth(meeting.y, meeting.m);
  const daysBefore = meeting.to; // Rate changes the day after the meeting decision
  const daysAfter = Math.max(1, totalDays - daysBefore);

  let impliedAfter;
  // If meeting is near end of month (<= 5 days left), next month's ZQ contract is cleaner if available
  if (daysAfter <= 5) {
    try {
      const nextM = meeting.m === 12 ? 1 : meeting.m + 1;
      const nextY = meeting.m === 12 ? meeting.y + 1 : meeting.y;
      impliedAfter = await fetchZqImpliedRate(nextY, nextM);
    } catch {
      impliedAfter = (rMonth * totalDays - baselineRate * daysBefore) / daysAfter;
    }
  } else {
    impliedAfter = (rMonth * totalDays - baselineRate * daysBefore) / daysAfter;
  }

  const deltaBps = (impliedAfter - baselineRate) * 100;
  let cut = 0;
  let hold = 0;
  let raise = 0;

  if (deltaBps >= 0) {
    const pRaise = Math.min(1, deltaBps / 25);
    raise = pRaise;
    hold = 1 - pRaise;
  } else {
    const pCut = Math.min(1, Math.abs(deltaBps) / 25);
    cut = pCut;
    hold = 1 - pCut;
  }

  const [cutPct, holdPct, raisePct] = normalizePercents([cut, hold, raise]);
  return {
    odds: { cut: cutPct, hold: holdPct, raise: raisePct, source: "CME Fed Funds Futures (ZQ)" },
    nextBaseline: impliedAfter,
  };
}

export async function runFedWatchJob() {
  const fedCache = await readCacheFile("fed");
  const allMeetings = Array.isArray(fedCache?.meetings) && fedCache.meetings.length
    ? fedCache.meetings
    : FALLBACK_MEETINGS;
  const rate = fedCache?.rate ?? { from: 4, to: 4.25 };
  let baselineRate = typeof fedCache?.effr === "number" ? fedCache.effr : (rate.from + rate.to) / 2;

  const now = Date.now();
  const upcoming = allMeetings.filter((m) => meetingDecisionUtc(m) > now).slice(0, 4);
  if (!upcoming.length) {
    throw new Error("No upcoming FOMC meetings available for FedWatch calculation");
  }

  // Try Polymarket first (clean per-meeting cut/hold/raise probabilities)
  let polymarketEvents = [];
  try {
    const raw = await fetchJson(POLYMARKET_FED_URL, { timeoutMs: 12_000 });
    if (Array.isArray(raw)) polymarketEvents = raw;
  } catch {
    // Will fall back to CME ZQ futures
  }

  const results = [];
  const sourcesUsed = new Set();

  for (const m of upcoming) {
    const poly = matchPolymarketEvent(polymarketEvents, m);
    if (poly) {
      sourcesUsed.add(poly.source);
      results.push({
        y: m.y,
        m: m.m,
        from: m.from,
        to: m.to,
        cut: poly.cut,
        hold: poly.hold,
        raise: poly.raise,
        source: poly.source,
      });
      // Advance baseline estimate roughly in case a later meeting needs ZQ fallback
      baselineRate += ((poly.raise - poly.cut) / 100) * 0.25;
      continue;
    }

    // Fallback: CME 30-Day Fed Funds Futures via Yahoo Finance
    try {
      const zq = await computeZqOdds(m, baselineRate);
      sourcesUsed.add(zq.odds.source);
      baselineRate = zq.nextBaseline;
      results.push({
        y: m.y,
        m: m.m,
        from: m.from,
        to: m.to,
        cut: zq.odds.cut,
        hold: zq.odds.hold,
        raise: zq.odds.raise,
        source: zq.odds.source,
      });
    } catch {
      // Skip meetings where neither feed has active contracts yet
    }
  }

  if (!results.length) {
    throw new Error("Both Polymarket and CME ZQ futures failed to produce FedWatch odds");
  }

  const payload = {
    source: [...sourcesUsed].join(" + "),
    updatedAt: Date.now(),
    rate,
    meetings: results,
  };

  const file = await writeCacheFile("fedwatch", payload);
  return {
    ok: true,
    file,
    source: payload.source,
    meetingsCount: results.length,
    updatedAt: payload.updatedAt,
  };
}
