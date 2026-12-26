import { fetchJson, loadLocalEnv, readCacheFile, writeCacheFile } from "./util.mjs";

const LOGIN_URL = "https://www.myfxbook.com/api/login.json";
const OUTLOOK_URL = "https://www.myfxbook.com/api/get-community-outlook.json";
const TARGET_PAIRS = ["XAUUSD", "EURUSD", "GBPUSD"];

function extractSessionFromEnvUrl() {
  const raw = (process.env.MYFXBOOK_getcommunitylisting || process.env.MYFXBOOK_OUTLOOK_URL || "").trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.searchParams.get("session")?.trim() || null;
  } catch {
    return null;
  }
}

async function loginMyfxbook() {
  const email = (process.env.MYFXBOOK_EMAIL || "").trim();
  const password = (process.env.MYFXBOOK_PASSWORD || "").trim();
  if (!email || !password) {
    throw new Error("Missing MYFXBOOK_EMAIL or MYFXBOOK_PASSWORD in environment.");
  }

  const url = `${LOGIN_URL}?email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`;
  const res = await fetchJson(url, { timeoutMs: 15_000 });
  if (res?.error || !res?.session) {
    throw new Error(`Myfxbook login failed: ${res?.message || "unknown error"}`);
  }

  const session = String(res.session).trim();
  await writeCacheFile("myfxbook-session", {
    session,
    createdAt: Date.now(),
  });
  return session;
}

async function fetchOutlook(session) {
  const url = `${OUTLOOK_URL}?session=${encodeURIComponent(session)}`;
  return fetchJson(url, { timeoutMs: 15_000 });
}

function normalizeSymbol(name) {
  return String(name ?? "").replace(/[^a-zA-Z]/g, "").toUpperCase();
}

function parseOutlook(raw) {
  const symbols = Array.isArray(raw?.symbols) ? raw.symbols : [];
  const byCode = new Map();
  for (const s of symbols) {
    if (!s || typeof s !== "object") continue;
    const code = normalizeSymbol(s.name);
    if (!code) continue;
    byCode.set(code, s);
  }

  const pairs = {};
  for (const pairId of TARGET_PAIRS) {
    const hit = byCode.get(pairId);
    if (!hit) continue;
    const longRaw = Number(hit.longPercentage);
    const shortRaw = Number(hit.shortPercentage);
    if (!Number.isFinite(longRaw)) continue;
    const long = Math.max(0, Math.min(100, Math.round(longRaw)));
    const short = Number.isFinite(shortRaw) ? Math.max(0, Math.min(100, 100 - long)) : 100 - long;
    pairs[pairId] = {
      long,
      short,
      longPositions: Number.isFinite(Number(hit.longPositions)) ? Number(hit.longPositions) : null,
      shortPositions: Number.isFinite(Number(hit.shortPositions)) ? Number(hit.shortPositions) : null,
      avgLongPrice: Number.isFinite(Number(hit.avgLongPrice)) ? Number(hit.avgLongPrice) : null,
      avgShortPrice: Number.isFinite(Number(hit.avgShortPrice)) ? Number(hit.avgShortPrice) : null,
    };
  }
  return pairs;
}

export async function runSentimentJob() {
  loadLocalEnv();

  // Reuse cached session first, then session from MYFXBOOK_getcommunitylisting URL, to minimize login calls
  const saved = await readCacheFile("myfxbook-session");
  let session = (typeof saved?.session === "string" && saved.session.trim()) || extractSessionFromEnvUrl();
  let data = null;

  if (session) {
    try {
      const attempt = await fetchOutlook(session);
      if (attempt && !attempt.error && Array.isArray(attempt.symbols)) {
        data = attempt;
      }
    } catch {
      // Fall through to fresh login
    }
  }

  // If session was missing, expired, or rejected, authenticate fresh once and retry
  if (!data) {
    session = await loginMyfxbook();
    const attempt = await fetchOutlook(session);
    if (!attempt || attempt.error || !Array.isArray(attempt.symbols)) {
      throw new Error(`Myfxbook community outlook failed: ${attempt?.message || "unexpected payload"}`);
    }
    data = attempt;
  }

  const pairs = parseOutlook(data);
  const found = Object.keys(pairs);
  if (!found.length) {
    throw new Error("Myfxbook response did not contain XAUUSD, EURUSD, or GBPUSD.");
  }

  const payload = {
    source: "Myfxbook Community Outlook",
    updatedAt: Date.now(),
    pairs,
  };

  const file = await writeCacheFile("sentiment", payload);
  return {
    ok: true,
    file,
    pairsCount: found.length,
    summary: Object.fromEntries(found.map((k) => [k, `${pairs[k].long}%L/${pairs[k].short}%S`])),
    updatedAt: payload.updatedAt,
  };
}
