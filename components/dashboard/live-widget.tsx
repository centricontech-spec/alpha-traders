"use client";

import { useEffect, useRef, useState } from "react";
import { pairById, pairs, timeframeById, type PairId, type TimeframeId } from "@/lib/dashboard/pairs";
import { useZone } from "@/lib/dashboard/member";

// TradingView's free widgets. Their script reads its settings from its own tag and adds a frame next to it.
// Docs: https://www.tradingview.com/widget-docs/

const HOST = "https://s3.tradingview.com/external-embedding/embed-widget-";
const WAIT = 12_000;

type Kind = "ticker-tape" | "technical-analysis" | "advanced-chart" | "events";

function LiveWidget({
  kind,
  name,
  settings,
  strip = false,
}: {
  kind: Kind;
  name: string;
  settings: Record<string, unknown>;
  /** One line high, so there is only room for a short message */
  strip?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);
  const text = JSON.stringify({ locale: "en", ...settings });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const container = document.createElement("div");
    container.className = "tradingview-widget-container";
    const inner = document.createElement("div");
    inner.className = "tradingview-widget-container__widget";
    const script = document.createElement("script");
    script.src = `${HOST}${kind}.js`;
    script.async = true;
    script.text = text;

    const frames = new MutationObserver(() => {
      const frame = el.querySelector("iframe");
      if (!frame) return;
      frame.title ||= name;
      setState("ready");
      frames.disconnect();
      clearTimeout(timer);
    });
    const fail = () => {
      setState("failed");
      frames.disconnect();
    };
    const timer = setTimeout(fail, WAIT);
    script.onerror = () => {
      clearTimeout(timer);
      fail();
    };
    // Wait one tick before loading. In development React mounts everything twice, and a script whose
    // box is already gone would still run and warn that its "contentWindow is not available".
    const begin = setTimeout(() => {
      frames.observe(el, { childList: true, subtree: true });
      container.append(inner, script);
      el.replaceChildren(container);
    });

    return () => {
      clearTimeout(begin);
      clearTimeout(timer);
      frames.disconnect();
      script.onerror = null;
      el.replaceChildren();
      setState("loading");
    };
  }, [kind, name, text, attempt]);

  return (
    <div className="ef-live h-full" data-ready={state === "ready" || undefined}>
      <div ref={box} className="h-full" />
      {state === "loading" && (
        <p className="ef-wait" role="status">
          Loading {name.toLowerCase()}
        </p>
      )}
      {state === "failed" && (
        <div className={`ef-wait px-4 ${strip ? "grid-flow-col items-baseline" : ""}`} role="alert">
          <p>
            {name} did not load.{!strip && " Check your connection, or pause your ad blocker for this site."}
          </p>
          <button type="button" className={strip ? "ef-link" : "ef-btn"} onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </button>
        </div>
      )}
    </div>
  );
}

const look = { colorTheme: "dark", isTransparent: true };

export const LiveTicker = () => (
  <LiveWidget
    strip
    kind="ticker-tape"
    name="Prices"
    settings={{
      ...look,
      symbols: pairs.map((p) => ({ proName: p.tv, title: p.code })),
      showSymbolLogo: false,
      displayMode: "regular",
    }}
  />
);

export const LiveGauge = ({ pair, timeframe }: { pair: PairId; timeframe: TimeframeId }) => (
  <LiveWidget
    kind="technical-analysis"
    name="Technicals"
    settings={{
      ...look,
      symbol: pairById(pair).tv,
      interval: timeframeById(timeframe).gauge,
      showIntervalTabs: false,
      displayMode: "single",
      width: "100%",
      height: "100%",
    }}
  />
);

export const LiveCalendar = () => (
  <LiveWidget
    kind="events"
    name="Economic calendar"
    settings={{
      ...look,
      width: "100%",
      height: "100%",
      // High impact only
      importanceFilter: "1",
      countryFilter: "us,eu,gb,de,fr,jp,cn,au,ca",
    }}
  />
);

export function LiveChart({ pair, timeframe, tools }: { pair: PairId; timeframe: TimeframeId; tools: boolean }) {
  const zone = useZone();
  if (!zone) return null;
  return (
    <LiveWidget
      kind="advanced-chart"
      name="Live chart"
      settings={{
        symbol: pairById(pair).tv,
        interval: timeframeById(timeframe).chart,
        timezone: zone,
        theme: "dark",
        style: "1",
        autosize: true,
        backgroundColor: "rgba(0, 0, 0, 0)",
        gridColor: "rgba(255, 236, 196, 0.06)",
        allow_symbol_change: false,
        save_image: false,
        hide_side_toolbar: !tools,
        hide_top_toolbar: !tools,
        hide_volume: true,
        overrides: {
          "mainSeriesProperties.candleStyle.upColor": "#3c9f82",
          "mainSeriesProperties.candleStyle.borderUpColor": "#3c9f82",
          "mainSeriesProperties.candleStyle.wickUpColor": "#3c9f82",
          "mainSeriesProperties.candleStyle.downColor": "#d8654c",
          "mainSeriesProperties.candleStyle.borderDownColor": "#d8654c",
          "mainSeriesProperties.candleStyle.wickDownColor": "#d8654c",
        },
      }}
    />
  );
}
