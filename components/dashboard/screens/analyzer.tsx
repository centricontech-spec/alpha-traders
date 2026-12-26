"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { site } from "@/lib/content";
import { useMember } from "@/lib/dashboard/member";
import { useSite } from "@/lib/dashboard/site-data";
import type { ChartReading } from "@/lib/dashboard/sample";
import { ChartPicker, chosenChart } from "../chart-picker";
import { DownIcon, UpIcon } from "../icons";
import { Page, PageHead } from "../ui";

type UsageInfo = {
  day: string;
  used: number;
  limit: number;
  remaining: number;
  unlimited: boolean;
};

type AnalysisState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "done"; reading: ChartReading; model: string }
  | { kind: "error"; message: string };

/** Resize large screenshots client-side so uploads are fast and light on Gemini tokens. */
async function compressChartImage(file: File): Promise<Blob> {
  if (file.size <= 350_000 && (file.type === "image/jpeg" || file.type === "image/webp")) {
    return file;
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new window.Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read image"));
      el.src = url;
    });

    const maxEdge = 1280;
    const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, w, h);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function AnalyzerScreen() {
  const file = chosenChart.use();
  const [state, setState] = useState<AnalysisState>({ kind: "idle" });
  const [usage, setUsage] = useState<UsageInfo | null>(null);
  const { plan } = useMember();
  const limit = useSite().checks[plan];

  useEffect(() => {
    let active = true;
    fetch("/api/analyze", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (active && json?.usage) setUsage(json.usage as UsageInfo);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [plan]);

  const pickFile = useCallback((next: File | null) => {
    chosenChart.set(next);
    setState({ kind: "idle" });
  }, []);

  const analyze = useCallback(async () => {
    if (!file) return;
    setState({ kind: "loading" });

    try {
      const compressed = await compressChartImage(file);
      const body = new FormData();
      const uploadName = compressed.type === "image/jpeg" ? "chart.jpg" : file.name || "chart.png";
      body.append("image", compressed, uploadName);

      const res = await fetch("/api/analyze", { method: "POST", body });
      const json = await res.json().catch(() => null);

      if (json?.usage) setUsage(json.usage as UsageInfo);

      if (!res.ok || !json?.ok || !json.reading) {
        setState({
          kind: "error",
          message: json?.error || "Could not analyze this chart right now. Please try again.",
        });
        return;
      }

      setState({
        kind: "done",
        reading: json.reading as ChartReading,
        model: String(json.model ?? "Gemini"),
      });
    } catch {
      setState({
        kind: "error",
        message: "Network error while checking your chart. Please try again.",
      });
    }
  }, [file]);

  const remainingText = usage
    ? usage.unlimited
      ? "Unlimited checks (local test mode)"
      : `${usage.remaining} of ${usage.limit} ${usage.limit === 1 ? "check" : "checks"} left today (${plan === "prime" ? "Prime" : "free"})`
    : `${limit} ${limit === 1 ? "check" : "checks"} a day with ${plan === "prime" ? "Prime" : "a free account"}`;

  return (
    <Page>
      <PageHead title="Chart analyzer" lead="Add a screenshot of any chart and get a second opinion in simple words.">
        <p className="ef-small text-[color:var(--soft)]">{remainingText}</p>
      </PageHead>

      <div className="mt-6 grid items-start gap-x-8 gap-y-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,6fr)]">
        <div className="lg:sticky lg:top-0">
          {file ? (
            <Chosen
              key={file.name + file.lastModified}
              file={file}
              loading={state.kind === "loading"}
              done={state.kind === "done"}
              onAsk={analyze}
              onClear={() => pickFile(null)}
            />
          ) : (
            <>
              <ChartPicker className="h-64" onPick={pickFile} />
              <ul className="ef-rows mt-5 text-[color:var(--soft)]">
                <li className="py-2.5">Show the pair name and the timeframe in the screenshot.</li>
                <li className="py-2.5">Leave at least 60 candles on the screen, so the trend is visible.</li>
                <li className="py-2.5">Hide your indicators if they cover the candles.</li>
              </ul>
            </>
          )}
        </div>
        <Answer state={state} onRetry={analyze} />
      </div>
    </Page>
  );
}

function Chosen({
  file,
  loading,
  done,
  onAsk,
  onClear,
}: {
  file: File;
  loading: boolean;
  done: boolean;
  onAsk: () => void;
  onClear: () => void;
}) {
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
        <button type="button" className="ef-btn ef-btn--gold" onClick={onAsk} disabled={loading}>
          {loading ? "Reading your chart..." : done ? "Check again" : "Check this chart"}
        </button>
        <button type="button" className="ef-btn ef-btn--quiet" onClick={onClear} disabled={loading}>
          Choose another
        </button>
        <span className="ef-dim ef-small min-w-0 truncate">{file.name}</span>
      </div>
      <p className="ef-dim ef-small mt-3">
        Crop out account balances or personal details before uploading.
      </p>
    </div>
  );
}

const biasTone = { Bullish: "ef-up", Bearish: "ef-down", Unclear: "" } as const;

function Answer({
  state,
  onRetry,
}: {
  state: AnalysisState;
  onRetry: () => void;
}) {
  const reading = state.kind === "done" ? state.reading : null;

  return (
    <section aria-label="Answer" aria-live="polite">
      {state.kind === "loading" && (
        <div className="mb-4 rounded-[10px] bg-[rgb(200_168_101/0.18)] px-4 py-3">
          Reading candles, trend structure, and price levels from your screenshot...
        </div>
      )}

      {state.kind === "error" && (
        <div className="mb-4 rounded-[10px] border border-[rgb(216_101_76/0.4)] bg-[rgb(216_101_76/0.14)] px-4 py-3">
          <p>{state.message}</p>
          <button type="button" className="ef-link mt-2" onClick={onRetry}>
            Try again
          </button>
        </div>
      )}

      {!reading && state.kind === "idle" && (
        <div className="ef-well !p-6">
          <h2 className="ef-h2">What you get</h2>
          <ul className="ef-rows mt-2 text-[color:var(--soft)]">
            <li className="py-2.5">The trend and how sure the AI is about it.</li>
            <li className="py-2.5">The reasons, in simple words.</li>
            <li className="py-2.5">The key price levels, and what would change the view.</li>
          </ul>
          <p className="ef-dim ef-small mt-3">The AI can be wrong. Use it as a second opinion, not as advice.</p>
        </div>
      )}
      {reading && <Reading r={reading} />}
    </section>
  );
}

function Reading({ r }: { r: ChartReading }) {
  return (
    <>
      <p className="ef-dim mb-3">AI reading of your chart</p>
      <div className="flex items-start justify-between gap-6">
        <div>
          <p className="text-[color:var(--soft)]">
            {r.pair}, {r.timeframe}
          </p>
          <p className={`ef-figure mt-1 flex items-center gap-2 text-[2.5rem] ${biasTone[r.bias]}`}>
            {r.bias}
            {r.bias === "Bullish" && <UpIcon className="h-8 w-8" />}
            {r.bias === "Bearish" && <DownIcon className="h-8 w-8" />}
          </p>
          <p className="mt-1 text-[color:var(--soft)]">How sure: {r.sure.toLowerCase()}</p>
        </div>
        <Image src="/logo-mark.png" alt={site.name} width={513} height={398} className="h-11 w-auto opacity-90" />
      </div>

      <h2 className="ef-h2 mt-6">Why</h2>
      <ul className="ef-rows mt-1">
        {r.why.map((w) => (
          <li key={w} className="py-2.5 text-pretty text-[color:var(--soft)]">
            {w}
          </li>
        ))}
      </ul>

      {r.levels.length > 0 && (
        <>
          <h2 className="ef-h2 mt-6">Key levels</h2>
          <ul className="ef-rows mt-1">
            {r.levels.map((l) => (
              <li key={`${l.price}-${l.name}`} className="grid grid-cols-[minmax(5rem,auto)_1fr] items-baseline gap-3 py-2.5">
                <span className="ef-figure ef-num text-lg">{l.price}</span>
                <span>
                  {l.name}
                  <span className="ef-dim ef-small block">{l.note}</span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      <h2 className="ef-h2 mt-6">What would change this</h2>
      <p className="mt-1 text-[color:var(--soft)]">{r.changes}</p>

      <p className="ef-dim ef-small mt-6 border-t border-[rgb(255_236_196/0.1)] pt-3">
        AI can be wrong. This is not financial advice.
      </p>
    </>
  );
}
