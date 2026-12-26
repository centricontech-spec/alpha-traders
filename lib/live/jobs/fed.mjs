import { fetchJson, fetchText, writeCacheFile } from "./util.mjs";

const NY_FED_EFFR = "https://markets.newyorkfed.org/api/rates/unsecured/effr/last/5.json";
const FRED_LOWER = "https://fred.stlouisfed.org/graph/fredgraph.csv?id=DFEDTARL";
const FRED_UPPER = "https://fred.stlouisfed.org/graph/fredgraph.csv?id=DFEDTARU";
const FED_MONETARY_RSS = "https://www.federalreserve.gov/feeds/press_monetary.xml";
const FOMC_CALENDAR_URL = "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm";
const CME_FEDWATCH_URL = "https://www.cmegroup.com/markets/interest-rates/cme-fedwatch-tool.html";

const MONTHS = {
  january: 1, jan: 1,
  february: 2, feb: 2,
  march: 3, mar: 3,
  april: 4, apr: 4,
  may: 5,
  june: 6, jun: 6,
  july: 7, jul: 7,
  august: 8, aug: 8,
  september: 9, sep: 9, sept: 9,
  october: 10, oct: 10,
  november: 11, nov: 11,
  december: 12, dec: 12,
};

function stripHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\u202f|\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseFraction(text) {
  const s = text.trim();
  const map = { "1/4": "0.25", "1/2": "0.50", "3/4": "0.75" };
  return map[s] ?? s;
}

function formatLongDateUtc(date) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

async function fetchTargetRate() {
  // Primary: official NY Fed EFFR JSON API (includes targetRateFrom, targetRateTo, and live EFFR)
  try {
    const data = await fetchJson(NY_FED_EFFR, { timeoutMs: 12_000 });
    const latest = Array.isArray(data?.refRates)
      ? data.refRates.find((r) => typeof r?.targetRateFrom === "number" && typeof r?.targetRateTo === "number")
      : null;
    if (latest) {
      return {
        from: Number(latest.targetRateFrom),
        to: Number(latest.targetRateTo),
        effr: typeof latest.percentRate === "number" ? Number(latest.percentRate) : (latest.targetRateFrom + latest.targetRateTo) / 2,
        effrDate: String(latest.effectiveDate ?? ""),
        rateSource: "Federal Reserve Bank of New York",
      };
    }
  } catch {
    // Fall through to FRED CSV
  }

  // Fallback: FRED direct CSV
  const [lowCsv, highCsv] = await Promise.all([
    fetchText(FRED_LOWER, { timeoutMs: 12_000 }),
    fetchText(FRED_UPPER, { timeoutMs: 12_000 }),
  ]);
  const lastVal = (csv) => {
    const lines = csv.trim().split(/\r?\n/).filter(Boolean);
    for (let i = lines.length - 1; i >= 1; i--) {
      const [date, val] = lines[i].split(",");
      const num = Number(val);
      if (Number.isFinite(num)) return { date, num };
    }
    throw new Error("No numeric FRED observation found");
  };
  const lo = lastVal(lowCsv);
  const hi = lastVal(highCsv);
  return {
    from: lo.num,
    to: hi.num,
    effr: (lo.num + hi.num) / 2,
    effrDate: lo.date,
    rateSource: "FRED (Federal Reserve Bank of St. Louis)",
  };
}

function parseLatestStatementItem(rssXml) {
  const items = [...rssXml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].map((m) => m[1]);
  const tag = (xml, name) => {
    const match = xml.match(new RegExp(`<${name}>\\s*(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?\\s*</${name}>`, "i"));
    return match ? match[1].trim() : "";
  };

  for (const item of items) {
    const title = tag(item, "title");
    if (/fomc statement/i.test(title)) {
      const link = tag(item, "link");
      const pubDateRaw = tag(item, "pubDate");
      const parsed = Date.parse(pubDateRaw);
      return {
        title,
        statement: link,
        date: Number.isFinite(parsed) ? formatLongDateUtc(new Date(parsed)) : pubDateRaw,
        publishedAt: Number.isFinite(parsed) ? parsed : null,
      };
    }
  }
  return null;
}

function summarizeStatementText(articleText, rate) {
  let action = `Target range set to ${rate.from.toFixed(2)}%–${rate.toFixed ? rate.to.toFixed(2) : rate.to}%.`;
  const rangeStr = `${rate.from.toFixed(2)}% to ${rate.to.toFixed(2)}%`;

  const raiseMatch = articleText.match(/decided to raise the target range[^.]{0,90}?by\s+([0-9/.\s]+?)\s*percentage\s+point/i);
  const lowerMatch = articleText.match(/decided to lower the target range[^.]{0,90}?by\s+([0-9/.\s]+?)\s*percentage\s+point/i);
  const holdMatch = articleText.match(/decided to maintain the target range/i);

  if (raiseMatch) {
    action = `Raised by ${parseFraction(raiseMatch[1])} points.`;
  } else if (lowerMatch) {
    action = `Cut by ${parseFraction(lowerMatch[1])} points.`;
  } else if (holdMatch) {
    action = `Held steady at ${rangeStr}.`;
  } else {
    action = `Target range is ${rangeStr}.`;
  }

  let vote = "";
  const voteRatio = articleText.match(/by a\s+(\d+)\s*[-–to]+\s*(\d+)\s+vote/i);
  if (voteRatio) {
    const yes = Number(voteRatio[1]);
    const no = Number(voteRatio[2]);
    vote = no === 0 ? ` All ${yes} members voted for it.` : ` Approved ${yes} to ${no}.`;
  }

  return `${action}${vote}`.trim();
}

async function fetchLatestStatement(rate) {
  const xml = await fetchText(FED_MONETARY_RSS, { timeoutMs: 15_000 });
  const item = parseLatestStatementItem(xml);
  if (!item?.statement) {
    throw new Error("Could not find FOMC statement in Federal Reserve RSS feed");
  }

  let text = `Target range is ${rate.from.toFixed(2)}% to ${rate.to.toFixed(2)}%.`;
  try {
    const html = await fetchText(item.statement, { timeoutMs: 15_000 });
    const articleMatch = html.match(/<div[^>]+id=["']article["'][^>]*>([\s\S]*?)<div[^>]+class=["'][^"']*lastUpdate/i)
      ?? html.match(/<div[^>]+id=["']article["'][^>]*>([\s\S]*?)<\/div>\s*<\/div>/i);
    const plain = stripHtml(articleMatch ? articleMatch[1] : html);
    text = summarizeStatementText(plain, rate);
  } catch {
    // Keep clean fallback text if statement body fetch fails
  }

  return {
    statement: item.statement,
    last: { date: item.date, text },
  };
}

function parseFomcCalendarHtml(html) {
  const meetings = [];
  const currentYear = new Date().getUTCFullYear();
  // Split by year panel headers like "2026 FOMC Meetings", "2027 FOMC Meetings"
  const yearBlocks = html.split(/(?=\b20\d{2}\s+FOMC\s+Meetings\b)/);

  for (const block of yearBlocks) {
    const yearMatch = block.match(/^(\d{4})\s+FOMC\s+Meetings/);
    if (!yearMatch) continue;
    const y = Number(yearMatch[1]);
    if (y < currentYear) continue;

    // Limit block to this year's panel
    const panelEnd = block.indexOf("panel-footer");
    const section = panelEnd > 0 ? block.slice(0, panelEnd) : block.slice(0, 25_000);

    const rowRegex = /fomc-meeting__month[^>]*>\s*<strong>([^<]+)<\/strong>[\s\S]*?fomc-meeting__date[^>]*>\s*([^<]+)<\/div>/gi;
    let m;
    while ((m = rowRegex.exec(section)) !== null) {
      const monthRaw = m[1].trim().toLowerCase();
      const dateRaw = m[2].replace(/\*/g, "").trim();
      // Ignore unscheduled / cancelled notes
      if (/cancelled|unscheduled/i.test(dateRaw)) continue;

      const dayMatch = dateRaw.match(/^(\d{1,2})(?:\s*[-–]\s*(\d{1,2}))?/);
      if (!dayMatch) continue;
      const from = Number(dayMatch[1]);
      const to = Number(dayMatch[2] ?? dayMatch[1]);

      // Handle cross-month like "Jan/Feb" or "April/May" -> decision is on the second day (second month)
      const parts = monthRaw.split("/").map((p) => MONTHS[p.trim()]).filter(Boolean);
      if (!parts.length) continue;
      const fromMonth = parts[0];
      const toMonth = parts.length > 1 && to < from ? parts[1] : parts[0];

      meetings.push({
        y,
        m: toMonth,
        fromMonth,
        from,
        to,
      });
    }
  }

  // Deduplicate and sort chronologically
  const seen = new Set();
  return meetings
    .filter((item) => {
      const key = `${item.y}-${item.m}-${item.to}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.y - b.y || a.m - b.m || a.to - b.to);
}

async function fetchFomcMeetings() {
  const html = await fetchText(FOMC_CALENDAR_URL, { timeoutMs: 15_000 });
  const meetings = parseFomcCalendarHtml(html);
  if (!meetings.length) {
    throw new Error("Could not parse upcoming FOMC meetings from federalreserve.gov");
  }
  return meetings;
}

export async function runFedJob() {
  const rateInfo = await fetchTargetRate();
  const [statementInfo, meetings] = await Promise.all([
    fetchLatestStatement({ from: rateInfo.from, to: rateInfo.to }),
    fetchFomcMeetings(),
  ]);

  const payload = {
    source: `${rateInfo.rateSource} & Federal Reserve`,
    updatedAt: Date.now(),
    rate: { from: rateInfo.from, to: rateInfo.to },
    effr: rateInfo.effr,
    effrDate: rateInfo.effrDate,
    last: statementInfo.last,
    statement: statementInfo.statement,
    calendar: FOMC_CALENDAR_URL,
    fedwatch: CME_FEDWATCH_URL,
    meetings,
  };

  const file = await writeCacheFile("fed", payload);
  return {
    ok: true,
    file,
    rate: `${rateInfo.from.toFixed(2)}%-${rateInfo.to.toFixed(2)}%`,
    meetingsCount: meetings.length,
    updatedAt: payload.updatedAt,
  };
}
