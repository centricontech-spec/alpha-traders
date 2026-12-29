"use client";

import { useNow } from "@/lib/dashboard/clock";
import { sampleOnly } from "@/lib/dashboard/config";
import { pairById, price, timeframeById, timeframes, type PairId, type TimeframeId } from "@/lib/dashboard/pairs";
import { sampleCandles, sampleQuotes } from "@/lib/dashboard/sample";
import { createStore } from "@/lib/dashboard/store";
import { Candles } from "../candles";
import { FullScreenButton, useFullScreen } from "../full-screen";
import { LiveChart } from "../live-widget";
import { PairPicker } from "../pair-picker";
import { Change, Page, PageHead, Sample, Segmented } from "../ui";

type Panel = { pair: PairId; timeframe: TimeframeId };
type Count = "1" | "2" | "4";

/** The member's own set of charts, remembered on this device. */
const chartsStore = createStore<{ count: Count; panels: Panel[] }>("ef-charts", {
  count: "1",
  panels: [
    { pair: "XAUUSD", timeframe: "4H" },
    { pair: "XAUUSD", timeframe: "1H" },
    { pair: "EURUSD", timeframe: "4H" },
    { pair: "GBPUSD", timeframe: "4H" },
  ],
});

/** Small drawings of one, two and four panes */
const CountIcon = ({ count }: { count: Count }) => (
  <svg viewBox="0 0 20 16" width="20" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <rect x="1" y="1" width="18" height="14" rx="2.5" />
    {count !== "1" && <path d="M10 1v14" />}
    {count === "4" && <path d="M1 8h18" />}
  </svg>
);

export function ChartScreen() {
  const { count, panels } = chartsStore.use();
  const shown = panels.slice(0, Number(count));

  const change = (index: number, next: Partial<Panel>) =>
    chartsStore.set((s) => ({ ...s, panels: s.panels.map((p, i) => (i === index ? { ...p, ...next } : p)) }));

  return (
    <Page fill>
      <PageHead title="Live chart">
        <Segmented
          label="How many charts"
          value={count}
          options={[
            { id: "1", name: <CountIcon count="1" />, title: "One chart" },
            { id: "2", name: <CountIcon count="2" />, title: "Two charts" },
            { id: "4", name: <CountIcon count="4" />, title: "Four charts" },
          ]}
          onChange={(next) => chartsStore.set((s) => ({ ...s, count: next }))}
        />
      </PageHead>
      <div
        className={`mt-4 grid min-h-0 flex-1 gap-2.5 ${count === "1" ? "auto-rows-fr" : "lg:auto-rows-fr lg:grid-cols-2"}`}
      >
        {shown.map((panel, i) => (
          <ChartPanel key={i} panel={panel} alone={count === "1"} onChange={(next) => change(i, next)} />
        ))}
      </div>
    </Page>
  );
}

function ChartPanel({ panel, alone, onChange }: { panel: Panel; alone: boolean; onChange: (next: Partial<Panel>) => void }) {
  const now = useNow();
  const pair = pairById(panel.pair);
  const tf = timeframeById(panel.timeframe);
  const quote = sampleQuotes[pair.id];
  const { ref, full, toggle } = useFullScreen<HTMLElement>();

  return (
    <section
      ref={ref}
      className={`ef-well ef-swap ef-chart flex min-h-0 flex-col ${full ? "" : alone ? "ef-fill" : "h-[25rem] lg:h-auto"}`}
      aria-label={`${pair.code}, ${tf.name}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <PairPicker value={pair.id} onChange={(id) => onChange({ pair: id })} />
        <Segmented
          label="Timeframe"
          value={panel.timeframe}
          options={timeframes.map((t) => ({ id: t.id, name: t.id, title: t.name }))}
          onChange={(id) => onChange({ timeframe: id })}
        />
        {sampleOnly && (
          <p className={`flex items-baseline gap-3 ${alone ? "" : "@max-[34rem]:hidden"}`}>
            <span className={`ef-figure ${alone ? "text-2xl" : "text-lg"}`}>{price(quote.price, pair)}</span>
            <Change value={quote.change} />
          </p>
        )}
        <span className="ml-auto">
          <FullScreenButton full={full} onClick={toggle} />
        </span>
      </div>
      <div className="mt-3 min-h-0 flex-1">
        {!sampleOnly ? (
          <LiveChart pair={pair.id} timeframe={panel.timeframe} tools={alone} />
        ) : (
          now !== null && (
            <Candles
              className="h-full"
              pair={pair}
              minutes={tf.minutes}
              candles={sampleCandles(pair.id, panel.timeframe, tf.minutes, now, 160)}
            />
          )
        )}
      </div>
      {sampleOnly && alone && (
        <p className="mt-2 text-right">
          <Sample text="Sample candles. The live site shows TradingView's chart here, with drawing tools." />
        </p>
      )}
    </section>
  );
}
