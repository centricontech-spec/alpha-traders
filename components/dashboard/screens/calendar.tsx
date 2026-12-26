"use client";

import { useState } from "react";
import { useNow } from "@/lib/dashboard/clock";
import { sampleOnly } from "@/lib/dashboard/config";
import { useZone } from "@/lib/dashboard/member";
import { sampleEvents, type Currency, type NewsEvent } from "@/lib/dashboard/sample";
import { closedReason, shownDay, tradingWeek } from "@/lib/dashboard/sessions";
import { clock, duration, sameDay, shortDate, zoneCity } from "@/lib/dashboard/time";
import { useLiveDashboard } from "@/lib/live/use-live";
import { ImpactIcon, impactName } from "../icons";
import { LiveCalendar } from "../live-widget";
import { Page, PageHead, Sample, Segmented } from "../ui";

export function CalendarScreen() {
  const zone = useZone();
  const { data: liveData } = useLiveDashboard();
  const lead = zone ? `Every time is in your time zone, ${zoneCity(zone)}.` : " ";
  if (!sampleOnly)
    return (
      <Page fill>
        <PageHead title="News calendar" lead="Big news moves the market. Check the week before you trade." />
        <div className="ef-well ef-fill mt-5 min-h-0 flex-1">
          <LiveCalendar />
        </div>
      </Page>
    );
  const calendarLive = Boolean(liveData?.calendar.live);
  return (
    <Page>
      <PageHead title="News calendar" lead={lead}>
        {calendarLive ? <span className="ef-dim ef-small">Forex Factory</span> : <Sample text="Sample week" />}
      </PageHead>
      <Week liveEvents={calendarLive ? (liveData?.calendar.events ?? []) : null} />
    </Page>
  );
}

const currencies: Currency[] = ["USD", "EUR", "GBP", "JPY", "CNY"];

function Week({ liveEvents }: { liveEvents: NewsEvent[] | null }) {
  const now = useNow();
  const zone = useZone();
  const [picked, setPicked] = useState<number | null>(null);
  const [least, setLeast] = useState<"1" | "2" | "3">("1");
  const [hidden, setHidden] = useState<Currency[]>([]);
  if (now === null || !zone) return null;

  const { day: today } = shownDay(now);
  const week = tradingWeek(today);
  const todayIndex = week.findIndex((d) => sameDay(d.date, today.date));
  const index = picked ?? todayIndex;
  const day = week[index];
  const closed = closedReason(day.date);
  const eventsForDay = (d: (typeof week)[number]) =>
    liveEvents ? liveEvents.filter((e) => e.at >= d.start && e.at < d.end) : sampleEvents(d);
  const all = eventsForDay(day);
  const events = all.filter((e) => e.impact >= Number(least) && !hidden.includes(e.currency));
  const noon = (d: (typeof week)[number]) => d.start + (d.end - d.start) * 0.75;

  return (
    <>
      <div className="mt-5 grid grid-cols-5 gap-1.5" role="group" aria-label="Day">
        {week.map((d, i) => {
          const high = eventsForDay(d).filter((e) => e.impact === 3).length;
          const [name, ...date] = shortDate(noon(d), zone).split(" ");
          return (
            <button
              key={d.start}
              type="button"
              aria-pressed={i === index}
              onClick={() => setPicked(i)}
              className={`rounded-[12px] px-2 py-2.5 text-left transition-colors sm:px-4 ${
                i === index
                  ? "bg-[linear-gradient(100deg,rgb(240_217_163/0.3),rgb(200_168_101/0.14))] text-[#fff4da] shadow-[inset_0_1px_0_rgb(255_236_196/0.24)]"
                  : "bg-[var(--well)] text-[color:var(--soft)] hover:text-bone"
              }`}
            >
              <span className="block font-medium">{i === todayIndex && !closedReason(today.date) ? "Today" : name}</span>
              <span className="ef-small block opacity-80">{date.join(" ")}</span>
              <span className="ef-small mt-1.5 flex items-center gap-1.5 max-sm:justify-start">
                {high > 0 ? (
                  <>
                    <ImpactIcon level={3} />
                    <span>
                      {high}
                      <span className="sr-only"> high impact events</span>
                    </span>
                  </>
                ) : (
                  <span className="opacity-60">{closedReason(d.date) ? "Closed" : "Quiet"}</span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Segmented
          label="Impact"
          value={least}
          options={[
            { id: "1", name: "All news" },
            { id: "2", name: "Medium and high" },
            { id: "3", name: "High only" },
          ]}
          onChange={setLeast}
        />
        <div className="ef-seg" role="group" aria-label="Currencies">
          {currencies.map((c) => (
            <label key={c}>
              <input
                type="checkbox"
                checked={!hidden.includes(c)}
                onChange={() => setHidden((h) => (h.includes(c) ? h.filter((x) => x !== c) : [...h, c]))}
              />
              {c}
            </label>
          ))}
        </div>
      </div>

      <div className="ef-well mt-3 !p-0">
        {closed || !events.length ? (
          <p className="px-5 py-12 text-center text-[color:var(--soft)]">
            {closed
              ? `The market is closed for ${closed === "weekend" ? "the weekend" : closed}.`
              : all.length
                ? "No news fits these filters. Show all news or add a currency."
                : "No news on this day."}
          </p>
        ) : (
          <EventTable events={events} now={now} zone={zone} />
        )}
      </div>
    </>
  );
}

function EventTable({ events, now, zone }: { events: NewsEvent[]; now: number; zone: string }) {
  const next = events.find((e) => e.at > now);
  return (
    <table className="w-full border-collapse text-left">
      <thead>
        <tr className="ef-small text-[color:var(--dim)] [&>th]:py-3 [&>th]:font-normal">
          <th className="w-20 pl-5 max-sm:w-16 max-sm:pl-4">Time</th>
          <th>Event</th>
          <th className="w-24 text-right max-sm:w-20 max-sm:pr-4">Actual</th>
          <th className="w-24 text-right max-sm:hidden">Forecast</th>
          <th className="w-28 pr-5 text-right max-sm:hidden">Previous</th>
        </tr>
      </thead>
      <tbody>
        {events.map((e) => {
          const past = e.at <= now;
          return (
            <tr key={e.id} className="border-t border-[rgb(255_236_196/0.08)] align-top [&>td]:py-3">
              <td className={`ef-num pl-5 max-sm:pl-4 ${past ? "ef-dim" : ""}`}>{clock(e.at, zone)}</td>
              <td className="pr-3">
                <span className="flex items-start gap-2.5">
                  <span className="mt-[0.3em]">
                    <ImpactIcon level={e.impact} />
                    <span className="sr-only">{impactName[e.impact]}</span>
                  </span>
                  <span>
                    <span className={past ? "text-[color:var(--soft)]" : ""}>{e.title}</span>
                    <span className="ef-dim ef-small block">
                      {e.currency}
                      {e.id === next?.id && <span className="text-[color:var(--candle)]">, in {duration(e.at - now)}</span>}
                      {e.forecast && <span className="sm:hidden">, forecast {e.forecast}</span>}
                    </span>
                  </span>
                </span>
              </td>
              <td className="ef-num text-right font-medium max-sm:pr-4">{past ? e.actual || "Out" : ""}</td>
              <td className="ef-num text-right text-[color:var(--soft)] max-sm:hidden">{e.forecast}</td>
              <td className="ef-num pr-5 text-right text-[color:var(--dim)] max-sm:hidden">{e.previous}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
