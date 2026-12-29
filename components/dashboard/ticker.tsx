"use client";

import { sampleOnly } from "@/lib/dashboard/config";
import { pairs, price } from "@/lib/dashboard/pairs";
import { sampleQuotes } from "@/lib/dashboard/sample";
import { LiveTicker } from "./live-widget";
import { Change, Sample } from "./ui";

/** The moving line of prices at the foot of the glass. TradingView's own line cannot be paused, so it is left out instead. */
export function Ticker({ still }: { still: boolean }) {
  if (!sampleOnly)
    return still ? null : (
      <div className="ef-ticker-live">
        <LiveTicker />
      </div>
    );

  const quotes = pairs.map((p) => (
    <li key={p.id}>
      <span className="ef-dim">{p.code}</span>
      <span className="ef-figure ef-num">{price(sampleQuotes[p.id].price, p)}</span>
      <Change value={sampleQuotes[p.id].change} />
    </li>
  ));
  const line = (
    <>
      {quotes}
      <li>
        <Sample text="Sample prices" />
      </li>
    </>
  );
  // The same list twice, so the line never shows a gap. Only the first is read out.
  return (
    <section className="ef-ticker" aria-label="Prices" data-still={still ? "" : undefined}>
      {/* The time grows with the list, so the line always moves at the same pace */}
      <div className="ef-ticker-run" style={{ animationDuration: `${pairs.length * 6}s` }}>
        {[0, 1].map((i) => (
          <ul key={i} aria-hidden={i > 0 ? true : undefined}>
            {line}
          </ul>
        ))}
      </div>
    </section>
  );
}
