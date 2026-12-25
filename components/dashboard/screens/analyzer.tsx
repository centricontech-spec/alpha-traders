"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { site } from "@/lib/content";
import { checksPerDay } from "@/lib/dashboard/config";
import { useNow } from "@/lib/dashboard/clock";
import { useMember } from "@/lib/dashboard/member";
import { pairById } from "@/lib/dashboard/pairs";
import { exampleCandles, exampleReading } from "@/lib/dashboard/sample";
import { Candles } from "../candles";
import { ChartPicker, chosenChart } from "../chart-picker";
import { DownIcon } from "../icons";
import { Page, PageHead } from "../ui";

export function AnalyzerScreen() {
  const file = chosenChart.use();
  const [asked, setAsked] = useState<File | null>(null);
  const { plan } = useMember();
  const limit = checksPerDay[plan];

  return (
    <Page>
      <PageHead title="Chart analyzer" lead="Add a screenshot of any chart and get a second opinion in simple words.">
        <p className="ef-small text-[color:var(--soft)]">
          {limit} {limit === 1 ? "check" : "checks"} a day with {plan === "prime" ? "Prime" : "a free account"}
        </p>
      </PageHead>

      <div className="mt-6 grid items-start gap-x-8 gap-y-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,6fr)]">
        <div className="lg:sticky lg:top-0">
          {file ? (
            <Chosen key={file.name + file.lastModified} file={file} asked={asked === file} onAsk={() => setAsked(file)} />
          ) : (
            <>
              <ChartPicker className="h-64" onPick={chosenChart.set} />
              <ul className="ef-rows mt-5 text-[color:var(--soft)]">
                <li className="py-2.5">Show the pair name and the timeframe in the screenshot.</li>
                <li className="py-2.5">Leave at least 60 candles on the screen, so the trend is visible.</li>
                <li className="py-2.5">Hide your indicators if they cover the candles.</li>
              </ul>
            </>
          )}
        </div>
        <Answer waiting={!!file && asked !== file} own={!!file && asked === file} />
      </div>
    </Page>
  );
}

function Chosen({ file, asked, onAsk }: { file: File; asked: boolean; onAsk: () => void }) {
  const [address, setAddress] = useState<string | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const show = requestAnimationFrame(() => setAddress(url));
    return () => {
      cancelAnimationFrame(show);
      URL.revokeObjectURL(url);
    };
  }, [file]);

  return (
    <div>
      <div className="ef-well grid min-h-64 place-items-center !p-2">
        {address && (
          // The member's own picture, straight from their device
          // eslint-disable-next-line @next/next/no-img-element
          <img src={address} alt={`Your screenshot, ${file.name}`} className="max-h-[60vh] w-full rounded-[9px] object-contain" />
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className="ef-btn ef-btn--gold" onClick={onAsk} disabled={asked}>
          Check this chart
        </button>
        <button type="button" className="ef-btn ef-btn--quiet" onClick={() => chosenChart.set(null)}>
          Choose another
        </button>
        <span className="ef-dim ef-small min-w-0 truncate">{file.name}</span>
      </div>
      <p className="ef-dim ef-small mt-3">Your picture stays on this device until the AI is connected.</p>
    </div>
  );
}

const biasTone = { Bullish: "ef-up", Bearish: "ef-down", Unclear: "" } as const;

function Answer({ waiting, own }: { waiting: boolean; own: boolean }) {
  const now = useNow();
  const r = exampleReading;
  const pair = pairById("XAUUSD");
  return (
    <section aria-label="Answer" aria-live="polite">
      {own ? (
        <p className="mb-4 rounded-[10px] bg-[rgb(200_168_101/0.18)] px-4 py-3">
          The AI is not connected yet, so this is the example answer. It is not about your chart.
        </p>
      ) : (
        <p className="ef-dim mb-3">{waiting ? "Example answer. Yours will look like this." : "Example answer"}</p>
      )}

      <div className="flex items-start justify-between gap-6">
        <div>
          <p className="text-[color:var(--soft)]">
            {r.pair}, {r.timeframe}
          </p>
          <p className={`ef-figure mt-1 flex items-center gap-2 text-[2.5rem] ${biasTone[r.bias]}`}>
            {r.bias}
            {r.bias === "Bearish" && <DownIcon className="h-8 w-8" />}
          </p>
          <p className="mt-1 text-[color:var(--soft)]">How sure: {r.sure.toLowerCase()}</p>
        </div>
        <Image src="/logo-mark.png" alt={site.name} width={513} height={398} className="h-11 w-auto opacity-90" />
      </div>

      <div className="ef-well mt-5 h-[17.25rem]">
        {now !== null && (
          <Candles
            all
            className="h-full"
            pair={pair}
            minutes={240}
            candles={exampleCandles(now)}
            levels={[
              { value: 3740, name: "3,740" },
              { value: 3630, name: "3,630" },
            ]}
          />
        )}
      </div>

      <h2 className="ef-h2 mt-6">Why</h2>
      <ul className="ef-rows mt-1">
        {r.why.map((w) => (
          <li key={w} className="py-2.5 text-pretty text-[color:var(--soft)]">
            {w}
          </li>
        ))}
      </ul>

      <h2 className="ef-h2 mt-6">Key levels</h2>
      <ul className="ef-rows mt-1">
        {r.levels.map((l) => (
          <li key={l.price} className="grid grid-cols-[5rem_1fr] items-baseline gap-3 py-2.5">
            <span className="ef-figure ef-num text-lg">{l.price}</span>
            <span>
              {l.name}
              <span className="ef-dim ef-small block">{l.note}</span>
            </span>
          </li>
        ))}
      </ul>

      <h2 className="ef-h2 mt-6">What would change this</h2>
      <p className="mt-1 text-[color:var(--soft)]">{r.changes}</p>

      <p className="ef-dim ef-small mt-6 border-t border-[rgb(255_236_196/0.1)] pt-3">
        AI can be wrong. This is not financial advice.
      </p>
    </section>
  );
}
