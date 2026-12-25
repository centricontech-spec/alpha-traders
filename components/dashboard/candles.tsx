"use client";

import { useId, useState } from "react";
import { useZone } from "@/lib/dashboard/member";
import { price, type Pair } from "@/lib/dashboard/pairs";
import type { Candle } from "@/lib/dashboard/sample";
import { clock, shortDate } from "@/lib/dashboard/time";
import { useSize } from "./ui";

export type Level = { value: number; name: string };

const AXIS = 62; // room for prices on the right
const FOOT = 22; // room for dates below

function steps(lo: number, hi: number, count: number) {
  const raw = (hi - lo) / count;
  const base = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * base).find((s) => s >= raw) ?? raw;
  const list: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v < hi; v += step) list.push(v);
  return list;
}

/** A candle chart for the sample data. The live site shows TradingView's own chart in the same place. */
export function Candles({
  pair,
  candles,
  minutes,
  levels = [],
  all = false,
  className = "",
}: {
  pair: Pair;
  candles: Candle[];
  minutes: number;
  levels?: Level[];
  /** Show every candle, however small the chart is. Otherwise a small chart shows the latest ones. */
  all?: boolean;
  className?: string;
}) {
  const [box, { w, h }] = useSize<HTMLDivElement>();
  const [picked, setPicked] = useState<number | null>(null);
  const zone = useZone() ?? "UTC";
  const id = useId();

  const width = Math.max(0, w - AXIS);
  const height = Math.max(0, h - FOOT);
  const fit = all ? candles.length : Math.max(12, Math.min(candles.length, Math.floor(width / 8.5)));
  const shown = candles.slice(-fit);
  const gap = width / fit;
  const hi = Math.max(...shown.map((k) => k.h), ...levels.map((l) => l.value));
  const lo = Math.min(...shown.map((k) => k.l), ...levels.map((l) => l.value));
  const pad = (hi - lo) * 0.07 || 1;
  const y = (v: number) => ((hi + pad - v) / (hi - lo + 2 * pad)) * height;
  const x = (i: number) => (i + 0.5) * gap;
  const body = Math.max(1.5, Math.min(11, gap < 6 ? gap * 0.62 : Math.round(gap * 0.62)));

  let up = "";
  let down = "";
  let upWick = "";
  let downWick = "";
  shown.forEach((k, i) => {
    const rising = k.c >= k.o;
    const top = y(Math.max(k.o, k.c));
    const tall = Math.max(1, Math.abs(y(k.o) - y(k.c)));
    const rect = `M${(x(i) - body / 2).toFixed(1)} ${top.toFixed(1)}h${body}v${tall.toFixed(1)}h${-body}z`;
    const wick = `M${x(i).toFixed(1)} ${y(k.h).toFixed(1)}V${y(k.l).toFixed(1)}`;
    if (rising) {
      up += rect;
      upWick += wick;
    } else {
      down += rect;
      downWick += wick;
    }
  });

  const last = shown[shown.length - 1];
  const k = picked === null ? last : (shown[picked] ?? last);
  const labels = steps(lo - pad, hi + pad, Math.max(2, Math.floor(height / 58)));
  const every = Math.max(1, Math.ceil(86 / gap));
  const when = (t: number) => (minutes >= 1440 ? shortDate(t + 12 * 3600_000, zone) : `${shortDate(t, zone)}, ${clock(t, zone)}`);
  const move = (by: number) => setPicked((p) => Math.max(0, Math.min(fit - 1, (p ?? fit - 1) + by)));

  return (
    <div className={`flex min-h-0 flex-col ${className}`}>
      <dl className="ef-num ef-small flex flex-wrap gap-x-3 gap-y-0.5 text-[color:var(--dim)]" aria-live="off" id={id}>
        {[
          ["Open", k.o],
          ["High", k.h],
          ["Low", k.l],
          ["Close", k.c],
        ].map(([name, v]) => (
          <div key={name} className="flex gap-1.5">
            <dt>{name}</dt>
            <dd className="text-[color:var(--soft)]">{price(v as number, pair)}</dd>
          </div>
        ))}
        <div className={picked === null ? "hidden" : ""}>{when(k.t)}</div>
      </dl>
      <div
        ref={box}
        className="relative mt-2 min-h-0 flex-1 touch-pan-y rounded-md"
        tabIndex={0}
        role="img"
        aria-label={`${pair.code} candle chart, sample data. Last price ${price(last.c, pair)}. Use the left and right arrow keys to read each candle.`}
        aria-describedby={id}
        onPointerMove={(e) => {
          const left = e.currentTarget.getBoundingClientRect().left;
          const i = Math.floor((e.clientX - left) / gap);
          setPicked(i >= 0 && i < fit ? i : null);
        }}
        onPointerLeave={() => setPicked(null)}
        onBlur={() => setPicked(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") move(-1);
          else if (e.key === "ArrowRight") move(1);
          else return;
          e.preventDefault();
        }}
      >
        {w > 0 && h > 0 && (
          <svg width={w} height={h} className="absolute inset-0 block overflow-visible" aria-hidden="true">
            {labels.map((v) => (
              <g key={v}>
                <line x1={0} x2={width} y1={y(v)} y2={y(v)} stroke="rgb(255 236 196 / 0.07)" />
                {Math.abs(y(v) - y(last.c)) > 16 && (
                  <text x={w} y={y(v) + 4} textAnchor="end" className="ef-num" fontSize={12} fill="var(--dim)">
                    {price(v, pair)}
                  </text>
                )}
              </g>
            ))}
            {shown.map((c, i) =>
              (fit - 1 - i) % every === Math.floor(every / 2) && x(i) > 34 && x(i) < width - 30 ? (
                <text key={c.t} x={x(i)} y={h - 5} textAnchor="middle" fontSize={12} fill="var(--dim)">
                  {minutes >= 240 ? shortDate(c.t + 6 * 3600_000, zone).replace(/^\w+ /, "") : clock(c.t, zone)}
                </text>
              ) : null,
            )}
            <path d={upWick} stroke="var(--rise)" strokeWidth={1} />
            <path d={downWick} stroke="var(--fall)" strokeWidth={1} />
            <path d={up} fill="var(--rise)" />
            <path d={down} fill="var(--fall)" />
            {levels.map((l) => {
              const at = y(l.value);
              const above = at - y(last.c); // how far the last price is above this level
              return (
                <g key={l.name}>
                  <line x1={0} x2={width} y1={at} y2={at} stroke="var(--bone)" strokeOpacity={0.55} />
                  {/* The name goes under its line when the last price would run through it */}
                  <text x={4} y={above > 2 && above < 20 ? at + 14 : at - 6} fontSize={12} fill="var(--bone)">
                    {l.name}
                  </text>
                </g>
              );
            })}
            <line x1={0} x2={width} y1={y(last.c)} y2={y(last.c)} stroke="var(--gold)" strokeOpacity={0.7} />
            <rect x={w - AXIS + 2} y={y(last.c) - 10} width={AXIS - 2} height={20} rx={5} fill="var(--gold)" />
            <text x={w - 5} y={y(last.c) + 4.5} textAnchor="end" className="ef-num" fontSize={12} fontWeight={600} fill="#17120a">
              {price(last.c, pair)}
            </text>
            {picked !== null && (
              <line x1={x(picked)} x2={x(picked)} y1={0} y2={height} stroke="var(--bone)" strokeOpacity={0.45} />
            )}
          </svg>
        )}
      </div>
    </div>
  );
}
