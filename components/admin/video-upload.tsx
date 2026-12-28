"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

const PIECE = 4 * 1024 * 1024;

const sizeOf = (bytes: number) => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(bytes / 1e6))} MB`);

/** Sends one video in pieces. Choosing the same file again after a dropped connection carries on where it stopped. */
export function VideoUpload({ lesson, title, bytes }: { lesson: number; title: string; bytes: number | null }) {
  const router = useRouter();
  const pick = useRef<HTMLInputElement>(null);
  const [sent, setSent] = useState<number | null>(null);
  const [problem, setProblem] = useState("");
  const [sure, setSure] = useState(false);

  async function send(file: File) {
    const kind = file.name.toLowerCase().endsWith(".webm") ? "webm" : "mp4";
    const url = `/api/admin/video?${new URLSearchParams({ lesson: String(lesson), size: String(file.size), kind, key: `${file.name}:${file.lastModified}` })}`;
    setProblem("");
    setSent(0);
    // Stops the tab being closed by mistake half way
    const stay = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", stay);
    try {
      const first = await fetch(url).then((r) => r.json());
      if (first.error) throw new Error(first.error);
      let at: number = first.received;
      let failures = 0;
      while (at < file.size) {
        setSent(at / file.size);
        try {
          const answer = await fetch(`${url}&offset=${at}`, {
            method: "PUT",
            headers: { "Content-Type": "application/octet-stream" },
            body: file.slice(at, at + PIECE),
          });
          const body = await answer.json();
          if (body.error) throw Object.assign(new Error(body.error), { final: true });
          at = body.received;
          failures = 0;
          if (body.done) break;
        } catch (error) {
          if ((error as { final?: boolean }).final || ++failures > 5) throw error;
          await new Promise((wait) => setTimeout(wait, failures * 2000));
        }
      }
      router.refresh();
    } catch (error) {
      const told = (error as { final?: boolean }).final;
      setProblem(told ? (error as Error).message : "The upload stopped. Choose the same file again to carry on.");
    } finally {
      window.removeEventListener("beforeunload", stay);
      setSent(null);
      if (pick.current) pick.current.value = "";
    }
  }

  async function remove() {
    setSure(false);
    await fetch(`/api/admin/video?lesson=${lesson}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="ad-row mt-2">
      {bytes !== null && (
        <>
          <span className="ef-small">Uploaded video, {sizeOf(bytes)}</span>
          <a href={`/api/video/${lesson}`} target="_blank" rel="noreferrer" className="ef-link">
            Watch
          </a>
          <button type="button" className="ef-btn ef-btn--quiet" onClick={sure ? remove : () => setSure(true)}>
            {sure ? "Yes, delete the video" : "Remove video"}
          </button>
        </>
      )}
      {sent === null ? (
        <label className="ef-btn cursor-pointer">
          {bytes === null ? "Upload a video" : "Replace it"}
          <input
            ref={pick}
            type="file"
            accept="video/mp4,video/webm,.mp4,.webm"
            className="sr-only"
            aria-label={`Video file for ${title}`}
            onChange={(e) => e.target.files?.[0] && void send(e.target.files[0])}
          />
        </label>
      ) : (
        <span className="ad-row" role="status">
          <progress value={sent} max={1} aria-label={`Uploading ${title}`} />
          <span className="ef-small ef-num">{Math.floor(sent * 100)}%. Keep this page open.</span>
        </span>
      )}
      {problem && (
        <p role="alert" className="ef-error">
          {problem}
        </p>
      )}
    </div>
  );
}
