"use client";

import Link from "next/link";
import { useState } from "react";
import { socials } from "@/lib/content";
import { useNow } from "@/lib/dashboard/clock";
import { useZone } from "@/lib/dashboard/member";
import { useSite } from "@/lib/dashboard/site-data";
import type { Headline } from "@/lib/dashboard/sample";
import { clock, duration, shortDate } from "@/lib/dashboard/time";
import { useLiveDashboard } from "@/lib/live/use-live";
import { OutsideIcon } from "../icons";
import { Page, PageHead, Segmented } from "../ui";

const discord = socials.find((s) => s.icon === "discord")?.href ?? "#";
type Filter = "all" | "XAU" | "USD" | "EUR" | "GBP";

export function NewsScreen() {
  const [about, setAbout] = useState<Filter>("all");
  const { headlines } = useSite();
  const news = (headlines ?? []).filter((n) => about === "all" || n.about === about);
  const days = [...new Set(news.map((n) => n.date))];

  return (
    <Page>
      <PageHead title="Live news" lead="What is moving gold and the dollar, newest first.">
        <Segmented
          label="News about"
          value={about}
          options={[
            { id: "all", name: "All" },
            { id: "XAU", name: "Gold" },
            { id: "USD", name: "USD" },
            { id: "EUR", name: "EUR" },
            { id: "GBP", name: "GBP" },
          ]}
          onChange={setAbout}
        />
      </PageHead>

      <div className="mt-6 grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div key={about} className="ef-swap min-w-0">
          {days.map((date) => (
            <section key={date} className="mb-7 grid gap-x-6 sm:grid-cols-[6.5rem_minmax(0,1fr)]" aria-label={shortDate(Date.parse(date), "UTC")}>
              <p className="ef-dim pt-3 max-sm:pt-0">{shortDate(Date.parse(date), "UTC")}</p>
              <ul className="ef-rows">
                {news
                  .filter((n) => n.date === date)
                  .map((n) => (
                    <Item key={n.id} item={n} big={n === news[0]} />
                  ))}
              </ul>
            </section>
          ))}
          {!news.length && <p className="ef-dim py-3">No headlines to show yet. The same news is posted on Discord.</p>}
        </div>
        <aside className="grid content-start gap-6 max-lg:sm:grid-cols-2">
          <NextBig />
          <section>
            <h2 className="ef-h2">Get it on Discord too</h2>
            <p className="ef-small mt-1 text-[color:var(--soft)]">The same news arrives in the server, where members talk about it.</p>
            <a href={discord} target="_blank" rel="noreferrer" className="ef-btn mt-3">
              Open Discord
            </a>
          </section>
        </aside>
      </div>
    </Page>
  );
}

function Item({ item, big }: { item: Headline; big: boolean }) {
  return (
    <li className="py-3 first:pt-3 max-sm:first:pt-1">
      <a href={item.href} target="_blank" rel="noreferrer" className="group block">
        <span
          className={`block text-pretty font-medium transition-colors group-hover:text-[color:var(--candle)] ${
            big ? "text-2xl leading-[1.2] tracking-[-0.012em]" : "text-[1.0625rem] leading-snug"
          }`}
        >
          {item.title}
        </span>
        <span className="mt-1.5 block text-pretty text-[color:var(--soft)]">{item.summary}</span>
        <span className="ef-dim ef-small mt-1.5 inline-flex items-center gap-1.5">
          {item.source}
          <OutsideIcon className="h-3.5 w-3.5" />
        </span>
      </a>
    </li>
  );
}

function NextBig() {
  const now = useNow();
  const zone = useZone();
  const { data: liveData } = useLiveDashboard();
  if (now === null || !zone) return <div />;

  const isLive = Boolean(liveData?.calendar.live);
  const upcoming = isLive ? (liveData?.calendar.events ?? []).filter((e) => e.at > now) : [];
  const next = upcoming.find((e) => e.impact === 3) ?? (isLive ? upcoming.find((e) => e.impact === 2) : undefined);

  return (
    <section>
      <div className="ef-well-head">
        <h2 className="ef-h2">Next big release</h2>
      </div>
      {next ? (
        <>
          <p className="ef-figure mt-2 text-[1.75rem]">{duration(next.at - now)}</p>
          <p className="mt-1">{next.title}</p>
          <p className="ef-dim ef-small">
            {next.currency} · {shortDate(next.at, zone)}, {clock(next.at, zone)}
          </p>
        </>
      ) : (
        <p className="ef-dim mt-2">{isLive ? "No high-impact release left this week." : "The calendar is not available right now."}</p>
      )}
      <Link href="/dashboard/calendar" className="ef-link mt-3">
        Open calendar
      </Link>
    </section>
  );
}
