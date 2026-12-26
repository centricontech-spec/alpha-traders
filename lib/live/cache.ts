import { readFile } from "node:fs/promises";
import path from "node:path";
import { fed as fallbackFed, fedMeetings as fallbackMeetings } from "@/lib/dashboard/fed";
import type { PairId } from "@/lib/dashboard/pairs";
import type { NewsEvent } from "@/lib/dashboard/sample";
import { readSetting } from "@/lib/server/content";
import type {
  LiveCalendarData,
  LiveDashboardPayload,
  LiveFedData,
  LiveFedMeeting,
  LiveFedWatchData,
  LiveFedWatchMeeting,
  LiveSentimentData,
  LiveSentimentPair,
} from "./types";

function getCachePath(name: string) {
  const dir = process.env.CACHE_DIR
    ? path.resolve(process.env.CACHE_DIR)
    : path.join(process.cwd(), "data", "cache");
  return path.join(dir, `${name}.json`);
}

/** Old numbers are not shown as live ones: each feed has an age past which it counts as missing. */
const fresh = (updatedAt: unknown, hours: number) => typeof updatedAt === "number" && Date.now() - updatedAt < hours * 3_600_000;

async function readJson<T>(name: string): Promise<T | null> {
  try {
    const raw = await readFile(getCachePath(name), "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function getLiveCalendar(): Promise<LiveCalendarData> {
  const cached = await readJson<{
    source?: string;
    updatedAt?: number;
    events?: NewsEvent[];
  }>("calendar");

  if (cached && Array.isArray(cached.events) && fresh(cached.updatedAt, 26)) {
    return {
      live: true,
      source: cached.source ?? "Forex Factory (FairEconomy)",
      updatedAt: typeof cached.updatedAt === "number" ? cached.updatedAt : null,
      events: cached.events,
    };
  }

  return {
    live: false,
    source: "Unavailable",
    updatedAt: null,
    events: [],
  };
}

/** Fed dates typed into the admin panel replace the automatic ones while the switch is on. */
export async function getLiveFed(): Promise<LiveFedData> {
  const automatic = await readFed();
  try {
    const own = await readSetting<Pick<LiveFedData, "rate" | "last" | "statement" | "meetings"> & { on: boolean }>("fed");
    if (own?.on) {
      const { rate, last, statement, meetings } = own;
      return { ...automatic, rate, last, statement, meetings, live: true, source: "Elite Forex Hub", updatedAt: null, effr: null, effrDate: null };
    }
  } catch (error) {
    console.error("Could not read the Fed dates", error);
  }
  return automatic;
}

async function readFed(): Promise<LiveFedData> {
  const cached = await readJson<{
    source?: string;
    updatedAt?: number;
    rate?: { from: number; to: number };
    effr?: number;
    effrDate?: string;
    last?: { date: string; text: string };
    statement?: string;
    calendar?: string;
    fedwatch?: string;
    meetings?: LiveFedMeeting[];
  }>("fed");

  if (cached?.rate && cached.last && Array.isArray(cached.meetings) && cached.meetings.length > 0) {
    return {
      live: true,
      source: cached.source ?? "Federal Reserve",
      updatedAt: typeof cached.updatedAt === "number" ? cached.updatedAt : null,
      rate: cached.rate,
      effr: typeof cached.effr === "number" ? cached.effr : null,
      effrDate: cached.effrDate ?? null,
      last: cached.last,
      statement: cached.statement ?? fallbackFed.statement,
      calendar: cached.calendar ?? fallbackFed.calendar,
      fedwatch: cached.fedwatch ?? fallbackFed.fedwatch,
      meetings: cached.meetings,
    };
  }

  return {
    live: false,
    source: "Static fallback",
    updatedAt: null,
    rate: fallbackFed.rate,
    effr: null,
    effrDate: null,
    last: fallbackFed.last,
    statement: fallbackFed.statement,
    calendar: fallbackFed.calendar,
    fedwatch: fallbackFed.fedwatch,
    meetings: fallbackMeetings,
  };
}

export async function getLiveFedWatch(): Promise<LiveFedWatchData> {
  const cached = await readJson<{
    source?: string;
    updatedAt?: number;
    meetings?: LiveFedWatchMeeting[];
  }>("fedwatch");

  if (cached && Array.isArray(cached.meetings) && cached.meetings.length > 0 && fresh(cached.updatedAt, 6)) {
    return {
      live: true,
      source: cached.source ?? "Market-implied odds",
      updatedAt: typeof cached.updatedAt === "number" ? cached.updatedAt : null,
      meetings: cached.meetings,
    };
  }

  return {
    live: false,
    source: "Unavailable",
    updatedAt: null,
    meetings: [],
  };
}

export async function getLiveSentiment(): Promise<LiveSentimentData> {
  const cached = await readJson<{
    source?: string;
    updatedAt?: number;
    pairs?: Partial<Record<PairId, LiveSentimentPair>>;
  }>("sentiment");

  if (cached?.pairs && Object.keys(cached.pairs).length > 0 && fresh(cached.updatedAt, 3)) {
    return {
      live: true,
      source: cached.source ?? "Myfxbook Community Outlook",
      updatedAt: typeof cached.updatedAt === "number" ? cached.updatedAt : null,
      pairs: cached.pairs,
    };
  }

  return {
    live: false,
    source: "Unavailable",
    updatedAt: null,
    pairs: {},
  };
}

export async function getLiveDashboardData(): Promise<LiveDashboardPayload> {
  const [calendar, fed, fedwatch, sentiment] = await Promise.all([
    getLiveCalendar(),
    getLiveFed(),
    getLiveFedWatch(),
    getLiveSentiment(),
  ]);
  return { calendar, fed, fedwatch, sentiment };
}
