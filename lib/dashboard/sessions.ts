import { addDays, atWallTime, wallClock, weekday, weekdayName, clock, duration, type DayDate } from "./time";

// The four trading sessions, as office hours on each city's own clock.
// Daylight saving is handled by the time zones, so these never need editing.
export type SessionId = "sydney" | "tokyo" | "london" | "newyork";

export const sessions: { id: SessionId; name: string; zone: string; open: number; close: number }[] = [
  { id: "sydney", name: "Sydney", zone: "Australia/Sydney", open: 7, close: 16 },
  { id: "tokyo", name: "Tokyo", zone: "Asia/Tokyo", open: 9, close: 18 },
  { id: "london", name: "London", zone: "Europe/London", open: 8, close: 17 },
  { id: "newyork", name: "New York", zone: "America/New_York", open: 8, close: 17 },
];

const NY = "America/New_York";
const HOUR = 3600_000;

/** Days when most brokers close the whole market. */
export function closedReason(date: DayDate): "weekend" | "Christmas Day" | "New Year's Day" | null {
  const w = weekday(date);
  if (w === 0 || w === 6) return "weekend";
  if (date.m === 12 && date.d === 25) return "Christmas Day";
  if (date.m === 1 && date.d === 1) return "New Year's Day";
  return null;
}

// The forex day runs from 5 pm in New York to 5 pm the next day.
export type TradingDay = { date: DayDate; start: number; end: number };

const dayFor = (date: DayDate): TradingDay => ({
  date,
  start: atWallTime(addDays(date, -1), 17, 0, NY),
  end: atWallTime(date, 17, 0, NY),
});

export function tradingDayAt(now: number): TradingDay {
  const ny = wallClock(now, NY);
  const today = { y: ny.y, m: ny.m, d: ny.d };
  return dayFor(ny.hour >= 17 ? addDays(today, 1) : today);
}

/** Today's trading day, or the next one when the market is closed. */
export function shownDay(now: number): { day: TradingDay; closed: ReturnType<typeof closedReason> } {
  const current = tradingDayAt(now);
  const closed = closedReason(current.date);
  let day = current;
  while (closedReason(day.date)) day = dayFor(addDays(day.date, 1));
  return { day, closed };
}

/** Monday to Friday of the week that holds this trading day. */
export function tradingWeek(day: TradingDay): TradingDay[] {
  const back = weekday(day.date) - 1;
  return [0, 1, 2, 3, 4].map((i) => dayFor(addDays(day.date, i - back)));
}

export type Window = { id: SessionId; name: string; from: number; to: number; opens: number; closes: number };

/** Each session's part of a trading day. Sydney appears again at the end, when the next day has begun there. */
export function windowsFor(day: TradingDay): Window[] {
  const list: Window[] = [];
  const add = (date: DayDate) => {
    if (closedReason(date)) return;
    for (const s of sessions) {
      const opens = atWallTime(date, s.open, 0, s.zone);
      const closes = atWallTime(date, s.close, 0, s.zone);
      const from = Math.max(opens, day.start);
      const to = Math.min(closes, day.end);
      if (to - from > HOUR / 4) list.push({ id: s.id, name: s.name, from, to, opens, closes });
    }
  };
  add(day.date);
  add(addDays(day.date, 1));
  return list;
}

export function openAt(now: number): Window[] {
  const day = tradingDayAt(now);
  if (closedReason(day.date)) return [];
  return windowsFor(day).filter((w) => w.from <= now && now < w.to);
}

const list = (names: string[]) =>
  names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

/** One sentence on the market right now, and what changes next. */
export function marketNow(now: number, zone: string): { title: string; next: string } {
  const { day, closed } = shownDay(now);
  if (closed) {
    return {
      title: closed === "weekend" ? "The market is closed for the weekend" : `The market is closed for ${closed}`,
      next: `It opens on ${weekdayName(day.start, zone)} at ${clock(day.start, zone)}, in ${duration(day.start - now)}.`,
    };
  }
  const open = openAt(now);
  const title = `${list(open.map((w) => w.name))} ${open.length > 1 ? "are open together" : "is open"}`;

  const changes = windowsFor(day)
    .flatMap((w) => [
      { at: w.opens, text: `${w.name} opens` },
      { at: w.closes, text: `${w.name} closes` },
    ])
    .filter((c) => c.at > now)
    .sort((a, b) => a.at - b.at);
  const c = changes[0];
  return { title, next: c ? `${c.text} at ${clock(c.at, zone)}, in ${duration(c.at - now)}.` : "" };
}
