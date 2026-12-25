import { verdict } from "@/lib/dashboard/sample";

const R = 80;
const point = (deg: number, r: number) => {
  const a = (Math.PI * (180 - deg)) / 180;
  return [100 + r * Math.cos(a), 96 - r * Math.sin(a)].map((n) => n.toFixed(1)).join(" ");
};
const arc = (from: number, to: number) => `M${point(from, R)}A${R} ${R} 0 0 1 ${point(to, R)}`;

// Five equal parts with a small gap between them
const zones = [0, 1, 2, 3, 4].map((i) => arc(i * 36 + (i ? 1.4 : 0), (i + 1) * 36 - (i < 4 ? 1.4 : 0)));
const tone = ["var(--fall)", "var(--fall)", "var(--bone)", "var(--rise)", "var(--rise)"];

/** What the indicators add up to, from strong sell on the left to strong buy on the right. */
export function Gauge({ votes }: { votes: [number, number, number] }) {
  const { text, score } = verdict(votes);
  const deg = Math.max(4, Math.min(176, (score + 1) * 90));
  const zone = Math.min(4, Math.floor(deg / 36));
  const [sell, neutral, buy] = votes;
  return (
    <div className="text-center">
      <svg viewBox="0 0 200 106" className="mx-auto mt-3 block w-full max-w-60" aria-hidden="true">
        {zones.map((d, i) => (
          <path key={d} d={d} fill="none" stroke={tone[i]} strokeOpacity={i === zone ? 1 : 0.26} strokeWidth={i === zone ? 9 : 6} />
        ))}
        <path
          d={`M${point(deg - 90, 3.4)}L${point(deg, 62)}L${point(deg + 90, 3.4)}Z`}
          fill="var(--candle)"
          style={{ transition: "d 300ms ease" }}
        />
        <circle cx="100" cy="96" r="6" fill="var(--candle)" />
      </svg>
      <p className="ef-figure mt-2 text-2xl">{text}</p>
      <dl className="ef-small mt-3 flex justify-center gap-5 text-[color:var(--soft)]">
        {[
          ["Sell", sell],
          ["Neutral", neutral],
          ["Buy", buy],
        ].map(([name, n]) => (
          <div key={name}>
            <dt className="ef-dim">{name}</dt>
            <dd className="ef-num text-base text-bone">{n}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
