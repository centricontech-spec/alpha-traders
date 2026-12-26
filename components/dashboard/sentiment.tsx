"use client";

import { pairs, type PairId } from "@/lib/dashboard/pairs";
import { useLiveDashboard } from "@/lib/live/use-live";

/** How many retail traders are long and short. Shown as information, not as a signal. */
export function Sentiment({ chosen }: { chosen?: PairId }) {
  const { status, data } = useLiveDashboard();
  const livePairs = data?.sentiment.live ? data.sentiment.pairs : null;

  if (!livePairs) {
    return <p className="ef-dim mt-4">{status === "loading" ? "Loading…" : "Sentiment is not available right now."}</p>;
  }

  return (
    <ul className="mt-4 grid gap-4">
      {pairs.map((p) => {
        const entry = livePairs[p.id];
        if (!entry) return null;
        const { long, short } = entry;
        return (
          <li key={p.id} className={`transition-opacity duration-300 ${chosen && chosen !== p.id ? "opacity-65" : ""}`}>
            <div className="flex items-baseline justify-between gap-3">
              <span className={chosen === p.id ? "font-medium" : ""}>{p.code}</span>
              <span className="ef-small text-[color:var(--soft)]">
                <span className="ef-num">{long}%</span> long, <span className="ef-num">{short}%</span> short
              </span>
            </div>
            <div className="mt-1.5 flex h-2 gap-0.5" aria-hidden="true">
              <span className="rounded-l-[4px] bg-[var(--rise)]" style={{ width: `${long}%` }} />
              <span className="flex-1 rounded-r-[4px] bg-[var(--fall)]" />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
