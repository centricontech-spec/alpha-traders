"use client";

import { useId, useRef, useState } from "react";
import { inOrder, journalStore, result, sampleTrades, showR, summary, type Trade } from "@/lib/dashboard/journal";
import { useMember } from "@/lib/dashboard/member";
import { pairById, price as showPrice, type PairId } from "@/lib/dashboard/pairs";
import { shortDate } from "@/lib/dashboard/time";
import { Field } from "../field";
import { BinIcon, CrossIcon } from "../icons";
import { PairPicker } from "../pair-picker";
import { Page, PageHead, PrimeOnly, Sample, Segmented, useSize, Well } from "../ui";

export function JournalScreen() {
  const { plan } = useMember();
  const saved = journalStore.use();
  const open = plan === "prime";
  const trades = inOrder(open ? saved : sampleTrades);
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <Page>
      <PageHead title="Journal" lead="Write down every trade. After twenty, you can see what works for you.">
        {open && trades.length > 0 && (
          <button type="button" className="ef-btn ef-btn--gold" onClick={() => dialog.current?.showModal()}>
            Add a trade
          </button>
        )}
      </PageHead>
      <div className="mt-6">
        <PrimeOnly
          title="Your own trade journal, with Prime"
          text="Type the entry, the stop and the exit. The journal works out the result and shows how you are doing over time."
          example="An example with sample trades"
        >
          {trades.length ? <Book trades={trades} /> : <Empty onAdd={() => dialog.current?.showModal()} />}
        </PrimeOnly>
      </div>
      <dialog
        ref={dialog}
        className="ef-dialog"
        aria-label="Add a trade"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        <TradeForm onClose={() => dialog.current?.close()} />
      </dialog>
    </Page>
  );
}

function Empty({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="ef-well grid justify-items-start gap-4 !p-8 sm:!p-12">
      <h2 className="ef-h1">Write down your last trade</h2>
      <p className="ef-lead">You need four things: the pair, the entry, the stop and the exit. A short note about why helps you most later.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="ef-btn ef-btn--gold" onClick={onAdd}>
          Add a trade
        </button>
      </div>
    </div>
  );
}

function Book({ trades }: { trades: Trade[] }) {
  const { count, won, lost, winRate, total, average } = summary(trades);
  const even = count - won - lost;
  const record = [won + lost > 0 && `${won} of ${won + lost} won`, even > 0 && `${even} break-even`].filter(Boolean).join(", ");
  const sample = trades.some((t) => t.id.startsWith("sample-"));
  return (
    <>
      <dl className="mb-6 flex flex-wrap items-end gap-x-12 gap-y-4">
        <div className="order-first">
          <dt className="text-[color:var(--soft)]">Result so far</dt>
          <dd className="ef-figure mt-1 text-[2.75rem]">{showR(total)}</dd>
        </div>
        {[
          ["Trades", String(count)],
          ["Win rate", winRate === null ? "\u2013" : `${winRate}%`, record],
          ["Average trade", showR(average)],
        ].map(([name, value, detail]) => (
          <div key={name}>
            <dt className="ef-small text-[color:var(--soft)]">{name}</dt>
            <dd className="mt-0.5">
              <span className="ef-figure text-xl">{value}</span>{" "}
              {detail && <span className="ef-small ml-1 text-[color:var(--soft)]">{detail}</span>}
            </dd>
          </div>
        ))}
        {sample && (
          <div className="ml-auto flex items-center gap-3 self-end">
            <Sample text="Sample trades" />
            <button type="button" className="ef-link" onClick={() => journalStore.set((t) => t.filter((x) => !x.id.startsWith("sample-")))}>
              Clear them
            </button>
          </div>
        )}
      </dl>

      <Well title="Your results added up" aside={<span className="ef-dim ef-small">1R is the amount you risk on a trade</span>}>
        <Curve trades={trades} />
      </Well>

      <h2 className="ef-h2 mt-8">All trades</h2>
      <ul className="ef-rows @container mt-1">
        {trades.toReversed().map((t) => (
          <TradeRow key={t.id} trade={t} />
        ))}
      </ul>
      <p className="ef-dim ef-small mt-4">Your trades are saved on this device.</p>
    </>
  );
}

function TradeRow({ trade: t }: { trade: Trade }) {
  const r = result(t);
  const pair = pairById(t.pair);
  return (
    <li className="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 gap-y-0.5 py-3 @[36rem]:grid-cols-[5.5rem_1fr_auto_5.5rem_auto] @[54rem]:grid-cols-[5.5rem_9rem_12rem_1fr_5.5rem_auto]">
      <span className="ef-dim @max-[36rem]:col-span-3">{shortDate(Date.parse(t.date), "UTC")}</span>
      <span>
        <span className="font-medium">{pair.code}</span> <span className="text-[color:var(--soft)]">{t.side}</span>
      </span>
      <span className="ef-num text-[color:var(--soft)] @max-[36rem]:order-5 @max-[36rem]:col-span-3">
        {showPrice(t.entry, pair)} to {showPrice(t.exit, pair)}
      </span>
      <span className="text-pretty text-[color:var(--soft)] @max-[36rem]:col-span-3 @max-[54rem]:order-6 @[36rem]:@max-[54rem]:col-span-4 @[36rem]:@max-[54rem]:col-start-2">
        {t.note}
      </span>
      <span className={`ef-figure ef-num text-right text-lg ${r > 0 ? "ef-up" : r < 0 ? "ef-down" : ""}`}>{showR(r)}</span>
      <button
        type="button"
        className="ef-icon-btn"
        aria-label={`Delete the ${pair.code} trade of ${shortDate(Date.parse(t.date), "UTC")}`}
        onClick={() => journalStore.set((all) => all.filter((x) => x.id !== t.id))}
      >
        <BinIcon />
      </button>
    </li>
  );
}

/** Every result added to the ones before it. */
function Curve({ trades }: { trades: Trade[] }) {
  const [box, { w, h }] = useSize<HTMLDivElement>();
  const [picked, setPicked] = useState<number | null>(null);
  const points = trades.reduce<number[]>((all, t) => [...all, all[all.length - 1] + result(t)], [0]);
  const hi = Math.max(1, ...points);
  const lo = Math.min(0, ...points);
  const left = 34;
  const right = 16;
  const x = (i: number) => left + (i / Math.max(1, points.length - 1)) * (w - left - right);
  const y = (v: number) => 14 + ((hi - v) / (hi - lo || 1)) * (h - 28);
  const line = points.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  const step = Math.max(1, Math.ceil((hi - lo) / 5));
  const marks: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) marks.push(v);
  const at = picked ?? points.length - 1;
  const trade = at > 0 ? trades[at - 1] : null;
  const end = points[points.length - 1];

  return (
    <>
      <p className="ef-small mt-1 min-h-5 text-[color:var(--soft)]" aria-live="off">
        {picked !== null && trade
          ? `${shortDate(Date.parse(trade.date), "UTC")}, ${pairById(trade.pair).code}: ${showR(result(trade))}, ${showR(points[at])} in total`
          : `After ${trades.length} trades: ${showR(end)}`}
      </p>
      <div
        ref={box}
        className="relative mt-2 h-56 touch-pan-y rounded-md"
        tabIndex={0}
        role="img"
        aria-label={`Line of results added up over ${trades.length} trades, ending at ${showR(end)}. Use the left and right arrow keys to read each trade. The full list is below.`}
        onPointerMove={(e) => {
          const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
          const i = Math.round(((px - left) / (w - left - right)) * (points.length - 1));
          setPicked(i >= 1 && i < points.length ? i : null);
        }}
        onPointerLeave={() => setPicked(null)}
        onBlur={() => setPicked(null)}
        onKeyDown={(e) => {
          const by = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
          if (!by) return;
          e.preventDefault();
          setPicked((p) => Math.max(1, Math.min(points.length - 1, (p ?? points.length - 1) + by)));
        }}
      >
        {w > 0 && (
          <svg width={w} height={h} className="absolute inset-0 block overflow-visible" aria-hidden="true">
            {marks.map((v) => (
              <g key={v}>
                <line x1={left} x2={w} y1={y(v)} y2={y(v)} stroke={v === 0 ? "rgb(255 236 196 / 0.3)" : "rgb(255 236 196 / 0.08)"} />
                <text x={left - 8} y={y(v) + 4} textAnchor="end" fontSize={12} fill="var(--dim)" className="ef-num">
                  {v < 0 ? `\u2212${-v}` : v}
                </text>
              </g>
            ))}
            <path d={line} fill="none" stroke="var(--bone)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            {picked !== null && <line x1={x(at)} x2={x(at)} y1={8} y2={h - 8} stroke="var(--bone)" strokeOpacity={0.4} />}
            <circle cx={x(at)} cy={y(points[at])} r={5} fill="var(--gold)" stroke="#14100a" strokeWidth={2} />
          </svg>
        )}
      </div>
    </>
  );
}

const empty = { date: "", pair: "XAUUSD" as PairId, side: "buy" as Trade["side"], entry: "", stop: "", exit: "", note: "" };

function TradeForm({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState(empty);
  const [tried, setTried] = useState(false);
  const id = useId();
  const put = (next: Partial<typeof empty>) => setForm((f) => ({ ...f, ...next }));

  const numbers = { entry: Number(form.entry), stop: Number(form.stop), exit: Number(form.exit) };
  const problems: Partial<Record<"date" | "entry" | "stop" | "exit", string>> = {};
  if (!form.date) problems.date = "Choose the day of the trade.";
  for (const key of ["entry", "stop", "exit"] as const) {
    if (!(numbers[key] > 0)) problems[key] = "Type a price.";
  }
  if (!problems.entry && !problems.stop) {
    if (form.side === "buy" && numbers.stop >= numbers.entry) problems.stop = "The stop of a buy is below the entry.";
    if (form.side === "sell" && numbers.stop <= numbers.entry) problems.stop = "The stop of a sell is above the entry.";
  }
  const ready = !Object.keys(problems).length;

  const price = (key: "entry" | "stop" | "exit", label: string) => (
    <Field
      label={label}
      name={key}
      className="ef-num"
      inputMode="decimal"
      autoComplete="off"
      value={form[key]}
      onChange={(e) => put({ [key]: e.target.value.replace(",", ".").replace(/[^\d.]/g, "") })}
      error={tried ? problems[key] : undefined}
    />
  );

  return (
    <form
      className="grid gap-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        const wrong = Object.keys(problems)[0];
        if (wrong) {
          const box = e.currentTarget.elements.namedItem(wrong);
          if (box instanceof HTMLElement) box.focus();
          return;
        }
        const trade: Trade = { id: crypto.randomUUID(), date: form.date, pair: form.pair, side: form.side, ...numbers, note: form.note.trim() };
        journalStore.set((all) => [...all, trade]);
        setForm({ ...empty, date: form.date, pair: form.pair });
        setTried(false);
        onClose();
      }}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-medium">Add a trade</h2>
        <button type="button" className="ef-icon-btn" aria-label="Close" onClick={onClose}>
          <CrossIcon />
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <PairPicker value={form.pair} onChange={(pair) => put({ pair })} />
        <Segmented
          label="Buy or sell"
          value={form.side}
          options={[
            { id: "buy", name: "Buy" },
            { id: "sell", name: "Sell" },
          ]}
          onChange={(side) => put({ side })}
        />
      </div>
      <Field label="Day" name="date" type="date" value={form.date} onChange={(e) => put({ date: e.target.value })} error={tried ? problems.date : undefined} />
      <div className="grid gap-3 sm:grid-cols-3">
        {price("entry", "Entry")}
        {price("stop", "Stop")}
        {price("exit", "Exit")}
      </div>
      <div className="ef-field">
        <label htmlFor={`${id}-note`}>Why did you take it?</label>
        <textarea id={`${id}-note`} className="ef-input" maxLength={280} value={form.note} onChange={(e) => put({ note: e.target.value })} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[color:var(--soft)]">
          {ready ? (
            <>
              Result <span className="ef-figure ef-num ml-1 text-lg text-bone">{showR(result({ side: form.side, ...numbers }))}</span>
            </>
          ) : (
            "Fill in the prices to see your result."
          )}
        </p>
        <button type="submit" className="ef-btn ef-btn--gold">
          Save trade
        </button>
      </div>
    </form>
  );
}
