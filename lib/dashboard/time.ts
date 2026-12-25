// Time helpers. Everything is stored as UTC milliseconds and shown in the member's own time zone.

export type DayDate = { y: number; m: number; d: number };

const partsFormat = new Map<string, Intl.DateTimeFormat>();

function wallParts(utc: number, zone: string) {
  let f = partsFormat.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    partsFormat.set(zone, f);
  }
  const p: Record<string, number> = {};
  for (const { type, value } of f.formatToParts(utc)) p[type] = Number(value);
  return p;
}

/** The calendar date and hour on a clock in `zone` at this moment. */
export function wallClock(utc: number, zone: string) {
  const p = wallParts(utc, zone);
  return { y: p.year, m: p.month, d: p.day, hour: p.hour, minute: p.minute };
}

function offsetAt(utc: number, zone: string) {
  const p = wallParts(utc, zone);
  const second = Math.floor(utc / 1000) * 1000;
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - second;
}

/** The moment when clocks in `zone` show this date and time. Handles daylight saving. */
export function atWallTime({ y, m, d }: DayDate, hour: number, minute: number, zone: string) {
  const guess = Date.UTC(y, m - 1, d, hour, minute);
  const first = guess - offsetAt(guess, zone);
  return guess - offsetAt(first, zone);
}

export function addDays({ y, m, d }: DayDate, days: number): DayDate {
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

/** 0 is Sunday, 6 is Saturday. */
export function weekday({ y, m, d }: DayDate) {
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function sameDay(a: DayDate, b: DayDate) {
  return a.y === b.y && a.m === b.m && a.d === b.d;
}

const shown = new Map<string, Intl.DateTimeFormat>();

function format(utc: number, zone: string, options: Intl.DateTimeFormatOptions) {
  const key = zone + JSON.stringify(options);
  let f = shown.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat("en-GB", { timeZone: zone, ...options });
    shown.set(key, f);
  }
  return f.format(utc);
}

export const clock = (utc: number, zone: string) =>
  format(utc, zone, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** "Thu 24 Dec" */
export const shortDate = (utc: number, zone: string) =>
  format(utc, zone, { weekday: "short", day: "numeric", month: "short" }).replace(",", "");

/** "24 December 2026" */
export const longDate = (utc: number, zone: string) =>
  format(utc, zone, { day: "numeric", month: "long", year: "numeric" });

export const weekdayName = (utc: number, zone: string) => format(utc, zone, { weekday: "long" });

/** "19 min", "2 h 10 min", "3 days" */
export function duration(ms: number) {
  const min = Math.max(1, Math.round(ms / 60000));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return min % 60 ? `${h} h ${min % 60} min` : `${h} h`;
  const days = Math.floor(h / 24);
  const rest = h % 24;
  if (days < 3 && rest) return `${days} ${days === 1 ? "day" : "days"} ${rest} h`;
  return `${Math.round(h / 24)} days`;
}

/** "Asia/Karachi" becomes "Karachi" */
export const zoneCity = (zone: string) => (zone.split("/").pop() ?? zone).replace(/_/g, " ");
