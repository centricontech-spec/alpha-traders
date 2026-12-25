"use client";

import { useId, useState } from "react";
import { createStore } from "@/lib/dashboard/store";
import { UploadIcon } from "./icons";

const TYPES = ["image/png", "image/jpeg", "image/webp"];
const LIMIT = 5 * 1024 * 1024;

/** The picture the member chose. Kept in memory only: it is never saved or sent until the AI is connected. */
export const chosenChart = createStore<File | null>(null, null);

export function checkChart(file: File): string | null {
  if (!TYPES.includes(file.type)) return "This file is not a picture. Use a PNG, JPG or WebP screenshot.";
  if (file.size > LIMIT) return "This picture is over 5 MB. Crop it or save it as JPG, then try again.";
  return null;
}

export function ChartPicker({ onPick, className = "" }: { onPick: (file: File) => void; className?: string }) {
  const id = useId();
  const [over, setOver] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const take = (file: File | undefined | null) => {
    if (!file) return;
    const wrong = checkChart(file);
    setProblem(wrong);
    if (!wrong) onPick(file);
  };

  return (
    <div className={className}>
      <label
        htmlFor={id}
        className={`flex h-full min-h-28 cursor-pointer flex-wrap content-center items-center justify-center gap-x-5 gap-y-3 rounded-[10px] border border-dashed px-4 py-5 text-center transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold ${
          over ? "border-gold bg-[rgb(200_168_101/0.14)]" : "border-[rgb(255_236_196/0.26)] hover:border-[rgb(255_236_196/0.5)]"
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          take(e.dataTransfer.files[0]);
        }}
      >
        <span className="ef-btn ef-btn--gold pointer-events-none">
          <UploadIcon />
          Choose a screenshot
        </span>
        <span className="ef-small text-[color:var(--soft)]">
          <span className="pointer-coarse:hidden">or drop it here. </span>PNG, JPG or WebP, up to 5 MB
        </span>
        <input
          id={id}
          type="file"
          accept={TYPES.join(",")}
          className="sr-only"
          onChange={(e) => {
            take(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      {problem && (
        <p className="ef-error mt-2" role="alert">
          {problem}
        </p>
      )}
    </div>
  );
}
