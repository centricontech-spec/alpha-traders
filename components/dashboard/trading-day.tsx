"use client";

import { useEffect, useState } from "react";
import { useNow } from "@/lib/dashboard/clock";
import { useZone } from "@/lib/dashboard/member";
import type { NewsEvent } from "@/lib/dashboard/sample";
import { shownDay, windowsFor, type SessionId } from "@/lib/dashboard/sessions";
import { clock } from "@/lib/dashboard/time";
import { useLiveDashboard } from "@/lib/live/use-live";
import { ImpactIcon, impactName } from "./icons";

const HOUR = 3600_000;
const row: Record<SessionId, number> = { sydney: 0, tokyo: 1, london: 2, newyork: 3 };

/** News within 40 minutes shares one mark, so marks never sit on top of each other. */
function groupEvents(events: NewsEvent[]) {
  const groups: NewsEvent[][] = [];
  for (const e of events) {
    const last = groups[groups.length - 1];
    if (last && e.at - last[0].at < 40 * 60_000) last.push(e);
    else groups.push([e]);
  }
  return groups;
}

/** Says where the marks come from. Without the calendar feed there are no marks. */
const MarksNote = ({ live }: { live: boolean }) => (
  <p className="ef-dim ef-small mt-2 flex min-h-[1.45em] items-center justify-end gap-1.5">
    {live && (
      <>
        <ImpactIcon level={3} />
        Medium and high-impact news, Forex Factory calendar
      </>
    )}
  </p>
);

/** The 24 hours of the forex day. Each session is a sheet of glass; where two overlap, more traders are in the market. */
export function TradingDay() {
  const now = useNow();
  const zone = useZone();
  const { data: liveData } = useLiveDashboard();
  const [shown, setShown] = useState<string | null>(null);
  const calendarLive = Boolean(liveData?.calendar.live);

  useEffect(() => {
    if (!shown) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setShown(null);
    const onPress = (e: PointerEvent) => {
      if (!(e.target as Element).closest?.(".ef-mark")) setShown(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPress);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPress);
    };
  }, [shown]);

  if (now === null || zone === null)
    return (
      <>
        <div className="ef-day" />
        <MarksNote live={calendarLive} />
      </>
    );

  const { day, closed } = shownDay(now);
  const length = day.end - day.start;
  const at = (t: number) => ((t - day.start) / length) * 100;
  const windows = windowsFor(day);
  const past = closed ? 0 : at(now);
  const nudge = (p: number) => (p < 8 ? "-12%" : p > 92 ? "-88%" : "-50%");
  const dayEvents = calendarLive
    ? (liveData?.calendar.events ?? []).filter((e) => e.at >= day.start && e.at < day.end && e.impact > 1)
    : [];

  const hours: number[] = [];
  for (let t = day.start; t < day.end; t += HOUR) hours.push(t);

  return (
    <>
      <div className="ef-day">
        {hours
          .filter((_, i) => i % 2 === 0)
          .map((t, i) => (
            <div key={t} className="ef-day-hour" style={{ left: `${at(t)}%` }} data-minor={i % 2 ? "" : undefined}>
              <span>{clock(t, zone)}</span>
            </div>
          ))}

        {windows.map((w) => {
          const open = !closed && w.from <= now && now < w.to;
          // The name moves out from under the "now" line when the line crosses it
          const gone = closed ? 0 : Math.max(0, Math.min(1, (now - w.from) / (w.to - w.from)));
          const besideNow = open && now - w.from < 3 * HOUR && gone < 0.6;
          const cut = w.opens < w.from ? `until ${clock(w.closes, zone)}` : w.closes > w.to ? `from ${clock(w.opens, zone)}` : null;
          return (
            <div
              key={`${w.id}-${w.from}`}
              className="ef-sheet"
              data-open={open ? "" : undefined}
              data-past={gone === 1 ? "" : undefined}
              aria-hidden="true"
              style={{
                left: `${at(w.from)}%`,
                width: `${at(w.to) - at(w.from)}%`,
                top: `calc(var(--step) * ${row[w.id]})`,
              }}
            >
              {open && <div className="ef-sheet-past" style={{ width: `${gone * 100}%` }} />}
              <div className="ef-sheet-text" style={besideNow ? { left: `${gone * 100}%` } : undefined}>
                <div className="font-medium">{w.name}</div>
                <div className="ef-sheet-hours">{cut ?? `${clock(w.opens, zone)} to ${clock(w.closes, zone)}`}</div>
              </div>
            </div>
          );
        })}

        {past > 0 && (
          <div className="ef-day-now" style={{ left: `${past}%`, "--nudge": nudge(past) } as React.CSSProperties}>
            <span>{clock(now, zone)}</span>
          </div>
        )}

        {groupEvents(dayEvents).map((group) => {
          const p = at(group[0].at);
          const top = Math.max(...group.map((e) => e.impact)) as 1 | 2 | 3;
          const id = group[0].id;
          const label = group.map((e) => `${clock(e.at, zone)} ${e.title}, ${impactName[e.impact].toLowerCase()}`).join("; ");
          return (
            <button
              key={id}
              type="button"
              className="ef-mark"
              style={{ left: `${p}%`, "--nudge": nudge(p) } as React.CSSProperties}
              data-past={!closed && group[0].at < now ? "" : undefined}
              aria-label={label}
              aria-expanded={shown === id}
              onClick={() => setShown(shown === id ? null : id)}
              onPointerEnter={(e) => e.pointerType === "mouse" && setShown(id)}
              onPointerLeave={(e) => e.pointerType === "mouse" && setShown(null)}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && setShown(id)}
              onBlur={() => setShown(null)}
            >
              <ImpactIcon level={top} />
              {shown === id && (
                <span className="ef-tip grid gap-1.5" aria-hidden="true">
                  {group.map((e) => (
                    <span key={e.id} className="grid grid-cols-[3rem_1fr] gap-x-2">
                      <span className="ef-num">{clock(e.at, zone)}</span>
                      <span>
                        {e.title}
                        <span className="ef-dim block text-[0.8125rem]">
                          {e.currency}, {impactName[e.impact].toLowerCase()}
                        </span>
                      </span>
                    </span>
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <ul className="ef-day-list" aria-label="Session hours in your time">
        {windows
          .filter((w, i) => windows.findIndex((x) => x.id === w.id) === i)
          .map((w) => (
            <li key={w.id}>
              <span>{w.name}</span>
              <span className="ef-num ef-dim">
                {clock(w.opens, zone)} to {clock(w.closes, zone)}
              </span>
            </li>
          ))}
      </ul>
      <MarksNote live={calendarLive} />
    </>
  );
}
