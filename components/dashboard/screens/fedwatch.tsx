"use client";

import { useState } from "react";
import { useNow } from "@/lib/dashboard/clock";
import { fed, fedMeetings } from "@/lib/dashboard/fed";
import { useZone } from "@/lib/dashboard/member";
import { sampleFedOdds } from "@/lib/dashboard/sample";
import { atWallTime, clock, duration, shortDate } from "@/lib/dashboard/time";
import { OutsideIcon } from "../icons";
import { Page, PageHead, Sample, Segmented, Well } from "../ui";

const pct = (n: number) => `${n.toFixed(2)}%`;
const month = (m: number, style: "short" | "long") =>
  new Intl.DateTimeFormat("en-GB", { month: style, timeZone: "UTC" }).format(Date.UTC(2027, m - 1, 15));

const meetings = fedMeetings.map((m) => ({
  ...m,
  name: `${m.from} and ${m.to} ${month(m.m, "long")} ${m.y}`,
  short: `${m.to} ${month(m.m, "short")}`,
  // The decision is published at 2 pm in Washington on the second day
  at: atWallTime({ y: m.y, m: m.m, d: m.to }, 14, 0, "America/New_York"),
}));

export function FedWatchScreen() {
  const now = useNow();
  const zone = useZone();
  const ahead = meetings.filter((m) => now === null || m.at > now);
  const next = ahead[0];
  const { from, to } = fed.rate;

  return (
    <Page>
      <PageHead title="FedWatch" lead="The US interest rate, the next decisions, and what traders expect from them.">
        <a href={fed.fedwatch} target="_blank" rel="noreferrer" className="ef-btn">
          Open CME FedWatch
          <OutsideIcon />
        </a>
      </PageHead>

      <div className="mt-7 grid gap-x-12 gap-y-8 sm:grid-cols-2">
        <section>
          <h2 className="text-[color:var(--soft)]">US interest rate now</h2>
          <p className="ef-figure mt-1.5 text-[clamp(2rem,1.2rem+2.4vw,3rem)]">
            {from.toFixed(2)} to {pct(to)}
          </p>
          <p className="mt-2 text-[color:var(--soft)]">
            {fed.last.text} Decided on {fed.last.date}.
          </p>
          <a href={fed.statement} target="_blank" rel="noreferrer" className="ef-link mt-2">
            Read the statement
            <OutsideIcon />
          </a>
        </section>
        {next && (
          <section>
            <h2 className="text-[color:var(--soft)]">Next decision</h2>
            <p className="ef-figure mt-1.5 text-[clamp(2rem,1.2rem+2.4vw,3rem)]">
              {now === null ? next.short : `In ${duration(next.at - now)}`}
            </p>
            <p className="mt-2 min-h-[2.9em] text-[color:var(--soft)]">
              {zone && `${shortDate(next.at, zone)} at ${clock(next.at, zone)} your time.`} The Fed meets on {next.name}.
            </p>
          </section>
        )}
      </div>

      <Odds list={ahead.slice(0, sampleFedOdds.length)} />

      <div className="mt-9 grid gap-x-12 gap-y-8 lg:grid-cols-2">
        <section>
          <h2 className="ef-h2">Dates to keep free</h2>
          <ul className="ef-rows mt-2">
            {ahead.slice(0, 5).map((m) => (
              <li key={m.at} className="flex justify-between gap-4 py-2.5">
                <span>{m.name}</span>
                <span className="ef-dim ef-num">{zone && `${shortDate(m.at, zone)}, ${clock(m.at, zone)}`}</span>
              </li>
            ))}
          </ul>
          <a href={fed.calendar} target="_blank" rel="noreferrer" className="ef-link mt-2">
            All dates at the Federal Reserve
            <OutsideIcon />
          </a>
        </section>
        <section>
          <h2 className="ef-h2">Why it matters for gold</h2>
          <p className="ef-lead mt-2">
            Gold pays no interest. When US rates rise, holding dollars pays more, so gold often comes under pressure. When rates
            fall, gold often gets support.
          </p>
          <p className="ef-lead mt-3">
            Price usually moves before the meeting, when traders change what they expect. A surprise moves it again on the day.
          </p>
        </section>
      </div>
    </Page>
  );
}

/** What traders think will happen, for one meeting at a time. */
function Odds({ list }: { list: typeof meetings }) {
  const [index, setIndex] = useState("0");
  const odds = sampleFedOdds[Number(index)] ?? sampleFedOdds[0];
  const { from, to } = fed.rate;
  const rows = [
    { name: "Raise", range: `${pct(from + 0.25)} to ${pct(to + 0.25)}`, chance: odds.raise },
    { name: "Stay the same", range: `${pct(from)} to ${pct(to)}`, chance: odds.hold },
    { name: "Cut", range: `${pct(from - 0.25)} to ${pct(to - 0.25)}`, chance: odds.cut },
  ];
  const top = Math.max(...rows.map((r) => r.chance));

  return (
    <Well title="What traders expect" className="mt-8" aside={<Sample text="Sample percentages" />}>
      <Segmented
        className="mt-3"
        label="Meeting"
        value={index}
        options={list.map((m, i) => ({ id: String(i), name: m.short, title: m.name }))}
        onChange={setIndex}
      />
      <ul className="mt-5 grid gap-4">
        {rows.map((r) => (
          <li key={r.name} className="grid grid-cols-[minmax(0,11.5rem)_1fr_3.25rem] items-center gap-x-4 max-sm:grid-cols-[1fr_auto]">
            <span>
              <span className={r.chance === top ? "font-medium" : ""}>{r.name}</span>
              <span className="ef-dim ef-small block">{r.range}</span>
            </span>
            <span className="h-5 max-sm:order-3 max-sm:col-span-2 max-sm:mt-1.5" aria-hidden="true">
              <span
                className="block h-full rounded-r-[4px] transition-[width] duration-300"
                style={{ width: `max(3px, ${r.chance}%)`, background: r.chance === top ? "var(--gold)" : "rgb(236 227 207 / 0.36)" }}
              />
            </span>
            <span className="ef-figure ef-num text-right text-xl">{r.chance}%</span>
          </li>
        ))}
      </ul>
    </Well>
  );
}
