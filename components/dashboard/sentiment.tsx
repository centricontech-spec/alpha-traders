import { pairs, type PairId } from "@/lib/dashboard/pairs";
import { sampleLong } from "@/lib/dashboard/sample";

/** How many retail traders are long and short. Shown as information, not as a signal. */
export function Sentiment({ chosen }: { chosen?: PairId }) {
  return (
    <ul className="mt-4 grid gap-4">
      {pairs.map((p) => {
        const long = sampleLong[p.id];
        return (
          <li key={p.id} className={chosen && chosen !== p.id ? "opacity-65" : ""}>
            <div className="flex items-baseline justify-between gap-3">
              <span className={chosen === p.id ? "font-medium" : ""}>{p.code}</span>
              <span className="ef-small text-[color:var(--soft)]">
                <span className="ef-num">{long}%</span> long, <span className="ef-num">{100 - long}%</span> short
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
