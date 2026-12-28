"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { sampleOnly } from "@/lib/dashboard/config";
import { useNow } from "@/lib/dashboard/clock";
import { lessonsStore, nextLesson, progress } from "@/lib/dashboard/lessons";
import { useMember, useZone } from "@/lib/dashboard/member";
import { useSite } from "@/lib/dashboard/site-data";
import { pairById, pairs, price, timeframeById, timeframes, watching } from "@/lib/dashboard/pairs";
import { sampleCandles, sampleQuotes, sampleVotes } from "@/lib/dashboard/sample";
import { marketNow } from "@/lib/dashboard/sessions";
import { clock, duration, shortDate } from "@/lib/dashboard/time";
import { useLiveDashboard } from "@/lib/live/use-live";
import { Candles } from "../candles";
import { ChartPicker, chosenChart } from "../chart-picker";
import { Gauge } from "../gauge";
import { ImpactIcon, impactName, LessonsIcon, OutsideIcon, PrimeIcon } from "../icons";
import { LiveChart, LiveGauge } from "../live-widget";
import { Sentiment } from "../sentiment";
import { TradingDay } from "../trading-day";
import { Change, Page, Sample, Segmented, Well } from "../ui";

export function HomeScreen() {
  const now = useNow();
  const zone = useZone();
  const market = now !== null && zone ? marketNow(now, zone) : null;

  return (
    <Page>
      <h1 className="ef-h1">{market?.title ?? "The market today"}</h1>
      <p className="ef-lead mt-1.5 min-h-[1.45em]">{market?.next}</p>

      <Well as="div" className="mt-5">
        <h2 className="sr-only">Trading sessions today, with news</h2>
        <TradingDay />
      </Well>

      <Markets />

      <div className="mt-9 grid gap-x-10 gap-y-9 lg:grid-cols-[5fr_7fr]">
        <ComingUp />
        <Headlines />
      </div>

      <div className="mt-9 grid gap-3 lg:grid-cols-[7fr_5fr]">
        <AnalyzerDrop />
        <Learn />
      </div>
      <PrimeLine />
    </Page>
  );
}

function Markets() {
  const { pair: pairId, timeframe: tfId } = watching.use();
  const now = useNow();
  const { data: liveData } = useLiveDashboard();
  const pair = pairById(pairId);
  const tf = timeframeById(tfId);
  const quote = sampleQuotes[pairId];
  const sentimentLive = Boolean(liveData?.sentiment.live);

  return (
    <section aria-label="Your market" className="mt-8">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Segmented
          label="Pair"
          value={pairId}
          options={pairs.map((p) => ({ id: p.id, name: p.code, title: p.name }))}
          onChange={(id) => watching.set((w) => ({ ...w, pair: id }))}
        />
        <Segmented
          label="Timeframe"
          value={tfId}
          options={timeframes.map((t) => ({ id: t.id, name: t.id, title: t.name }))}
          onChange={(id) => watching.set((w) => ({ ...w, timeframe: id }))}
        />
        <Link href="/dashboard/chart" className="ef-link ml-auto max-sm:hidden">
          Open live chart
        </Link>
      </div>

      {/* Columns follow the width of the pane, not of the window, so no card gets too narrow to read */}
      <div className="@container">
        <div className="grid gap-3 @[36rem]:grid-cols-2 @[62rem]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <Well as="div" className="flex h-[23rem] flex-col @[36rem]:col-span-2 @[62rem]:col-span-1">
            {sampleOnly ? (
              <>
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <h2 className="sr-only">{pair.name}</h2>
                  <p className="ef-figure text-[2rem]">{price(quote.price, pair)}</p>
                  <p>
                    <Change value={quote.change} /> <span className="ef-dim">today</span>
                  </p>
                  <span className="ml-auto">
                    <Sample />
                  </span>
                </div>
                {now !== null && (
                  <Candles
                    className="mt-3 flex-1"
                    pair={pair}
                    minutes={tf.minutes}
                    candles={sampleCandles(pairId, tfId, tf.minutes, now)}
                  />
                )}
              </>
            ) : (
              <LiveChart pair={pairId} timeframe={tfId} tools={false} />
            )}
          </Well>

          <Well title="Technicals" className="flex h-[23rem] flex-col" aside={sampleOnly && <Sample />}>
            {sampleOnly ? (
              <>
                <Gauge votes={sampleVotes[pairId][tfId]} />
                <p className="ef-dim ef-small mt-auto text-center">26 indicators, {tf.name} chart</p>
              </>
            ) : (
              <div className="min-h-0 flex-1">
                <LiveGauge pair={pairId} timeframe={tfId} />
              </div>
            )}
          </Well>

          <Well
            title="Sentiment"
            className="flex flex-col @[36rem]:h-[23rem]"
            aside={sentimentLive && <span className="ef-dim ef-small">Myfxbook</span>}
          >
            <Sentiment chosen={pairId} />
            <p className="ef-dim ef-small mt-auto pt-4">
              What retail traders hold now. It is information, not a signal.
            </p>
          </Well>
        </div>
      </div>
    </section>
  );
}

function ComingUp() {
  const now = useNow();
  const zone = useZone();
  const { data: liveData } = useLiveDashboard();
  if (now === null || !zone) return <div />;

  const isLive = Boolean(liveData?.calendar.live);
  const events = isLive ? (liveData?.calendar.events ?? []).filter((e) => e.at > now).slice(0, 4) : [];

  return (
    <section aria-labelledby="coming-up">
      <div className="ef-well-head">
        <h2 id="coming-up" className="ef-h2">
          Coming up
        </h2>
        {isLive && <span className="ef-dim ef-small">Forex Factory</span>}
      </div>
      {events.length > 0 ? (
        <ul className="ef-rows mt-2">
          {events.map((e) => (
            <li key={e.id} className="grid grid-cols-[4.25rem_1fr_auto] items-baseline gap-x-3 py-2.5">
              <span className="ef-num">{clock(e.at, zone)}</span>
              <span>
                {e.title}
                <span className="ef-dim ef-small block">
                  {e.currency}, {e.at - now < 86_400_000 ? `in ${duration(e.at - now)}` : shortDate(e.at, zone)}
                </span>
              </span>
              <span className="self-center">
                <ImpactIcon level={e.impact} />
                <span className="sr-only">{impactName[e.impact]}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="ef-dim mt-3 py-2">
          {isLive ? "No more scheduled releases left this week. Next week\u2019s calendar loads before Monday\u2019s open." : "The calendar is not available right now."}
        </p>
      )}
      <Link href="/dashboard/calendar" className="ef-link mt-2">
        Full calendar
      </Link>
    </section>
  );
}

function Headlines() {
  const { headlines } = useSite();
  return (
    <section aria-labelledby="headlines">
      <div className="ef-well-head">
        <h2 id="headlines" className="ef-h2">
          Latest headlines
        </h2>
      </div>
      {headlines ? (
        <ul className="ef-rows mt-2">
          {headlines.slice(0, 4).map((n) => (
            <li key={n.id} className="py-2.5">
              <a href={n.href} target="_blank" rel="noreferrer" className="group flex items-baseline justify-between gap-4">
                <span className="text-pretty group-hover:text-[color:var(--candle)]">{n.title}</span>
                <OutsideIcon className="ef-dim h-3.5 w-3.5 flex-none self-center" />
              </a>
              <p className="ef-dim ef-small">
                {n.source}, {shortDate(Date.parse(n.date), "UTC")}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="ef-dim mt-3 py-2">No headlines yet today.</p>
      )}
      <Link href="/dashboard/news" className="ef-link mt-2">
        All news
      </Link>
    </section>
  );
}

function AnalyzerDrop() {
  const router = useRouter();
  return (
    <Well title="Get a second opinion on your chart" className="flex flex-col">
      <p className="ef-lead mt-1">
        Add a screenshot of any chart. You get the trend, the key levels and the reason in simple words.
      </p>
      <ChartPicker
        className="mt-4 flex-1"
        onPick={(file) => {
          chosenChart.set(file);
          router.push("/dashboard/analyzer");
        }}
      />
    </Well>
  );
}

function Learn() {
  const done = lessonsStore.use();
  const { modules } = useSite();
  const next = nextLesson(modules, done);
  const { finished, total } = progress(modules, done);
  if (!next) return null;
  return (
    <Well title={finished ? "Continue learning" : "Start learning"} className="flex flex-col">
      <Link
        href="/dashboard/learning"
        className="mt-3 flex flex-1 items-center gap-4 rounded-[10px] bg-[var(--lit)] p-4 transition-colors hover:bg-[rgb(255_236_196/0.19)]"
      >
        <span className="grid h-12 w-12 flex-none place-items-center rounded-full bg-gold text-[#17120a]">
          <LessonsIcon className="h-6 w-6" />
        </span>
        <span>
          <span className="block text-[1.0625rem] font-medium">{next.module}</span>
          <span className="ef-small block text-[color:var(--soft)]">
            Lesson {next.number} of {next.of}
          </span>
        </span>
      </Link>
      <div className="mt-4">
        <div className="ef-meter" role="progressbar" aria-label="Lessons finished" aria-valuenow={finished} aria-valuemin={0} aria-valuemax={total}>
          <span style={{ width: `${(finished / total) * 100}%` }} />
        </div>
        <p className="ef-dim ef-small mt-2">
          {finished} of {total} lessons finished
        </p>
      </div>
    </Well>
  );
}

function PrimeLine() {
  const { plan } = useMember();
  if (plan === "prime") return null;
  return (
    <section className="mt-9 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-[rgb(255_236_196/0.1)] pt-6">
      <div>
        <h2 className="text-lg font-medium">Go further with Elite Forex Prime</h2>
        <p className="ef-lead">All premium lessons, your own trade journal and more chart checks every day.</p>
      </div>
      <Link href="/dashboard/prime" className="ef-btn ef-btn--gold">
        <PrimeIcon />
        Upgrade to Prime
      </Link>
    </section>
  );
}
