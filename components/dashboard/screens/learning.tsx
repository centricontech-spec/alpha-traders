"use client";

import Link from "next/link";
import { useState } from "react";
import { lessonsStore, nextLesson, progress } from "@/lib/dashboard/lessons";
import type { Module } from "@/lib/dashboard/modules";
import { useMember } from "@/lib/dashboard/member";
import { useSite } from "@/lib/dashboard/site-data";
import { ChevronIcon, LockIcon, PlayIcon, PrimeIcon, TickIcon } from "../icons";
import { Page, PageHead } from "../ui";

export function LearningScreen() {
  const done = lessonsStore.use();
  const { plan } = useMember();
  const [picked, setPicked] = useState<string | null>(null);
  const { modules } = useSite();
  const all = modules.flatMap((m) => m.lessons.map((lesson, i) => ({ lesson, lessonModule: m, number: i + 1 })));
  const current = picked ?? nextLesson(modules, done)?.id;
  const index = Math.max(0, all.findIndex((x) => x.lesson.id === current));
  const { finished: count, total } = progress(modules, done);

  const toggle = (id: string) => lessonsStore.set((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]));

  if (!all.length) {
    return (
      <Page>
        <PageHead title="Lessons" lead="No lessons have been added yet." />
      </Page>
    );
  }
  const { lesson, lessonModule, number } = all[index];
  const locked = lessonModule.prime && plan === "free";
  const finished = done.includes(lesson.id);
  const goNext = () => {
    if (!finished) toggle(lesson.id);
    if (all[index + 1]) setPicked(all[index + 1].lesson.id);
  };

  return (
    <Page>
      <PageHead title="Lessons" lead="Learn the process behind the daily analysis, one step at a time.">
        <div className="w-full sm:w-56">
          <div className="ef-meter" role="progressbar" aria-label="Lessons finished" aria-valuenow={count} aria-valuemin={0} aria-valuemax={total}>
            <span style={{ width: `${(count / total) * 100}%` }} />
          </div>
          <p className="ef-small mt-1.5 text-[color:var(--soft)]">
            {count} of {total} lessons finished
          </p>
        </div>
      </PageHead>

      <div className="mt-6 grid items-start gap-x-8 gap-y-7 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <section aria-label="Lesson" className="lg:sticky lg:top-0">
          <div key={lesson.id} className="ef-swap">
            <div className={`ef-well grid aspect-video place-items-center overflow-hidden text-center ${!locked && lesson.video ? "!p-0" : "!p-6"}`}>
              {locked ? (
                <div className="grid justify-items-center gap-3">
                  <LockIcon className="h-8 w-8 text-gold-hi" />
                  <p className="max-w-xs text-pretty">This lesson is part of Elite Forex Prime.</p>
                  <Link href="/dashboard/prime" className="ef-btn ef-btn--gold">
                    <PrimeIcon />
                    Upgrade to Prime
                  </Link>
                </div>
              ) : lesson.video ? (
                <Video url={lesson.video} title={lesson.title} />
              ) : (
                <div className="grid justify-items-center gap-4">
                  <span className="grid h-16 w-16 place-items-center rounded-full bg-gold text-[#17120a]">
                    <PlayIcon className="h-8 w-8" />
                  </span>
                  <p className="ef-small text-[color:var(--soft)]">The video for this lesson is coming soon</p>
                </div>
              )}
            </div>
            <h2 className="mt-4 text-xl font-medium">{lessonModule.title}</h2>
            <p className="ef-dim">
              {lesson.title === `Lesson ${number}` ? "" : `${lesson.title} · `}Lesson {number} of {lessonModule.lessons.length}
            </p>
            <p className="ef-lead mt-2">{lessonModule.body}</p>
            {!locked && (
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" className="ef-btn ef-btn--gold" onClick={goNext}>
                  {finished ? "Next lesson" : "Finish and go to the next"}
                </button>
                {finished && (
                  <button type="button" className="ef-btn ef-btn--quiet" onClick={() => toggle(lesson.id)}>
                    Mark as not finished
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        <div className="ef-rows">
          {modules.map((m) => (
            <ModuleRow
              key={m.id}
              module={m}
              current={lesson.id}
              done={done}
              locked={m.prime && plan === "free"}
              onPick={setPicked}
            />
          ))}
        </div>
      </div>
    </Page>
  );
}

function ModuleRow({
  module: m,
  current,
  done,
  locked,
  onPick,
}: {
  module: Module;
  current: string;
  done: string[];
  locked: boolean;
  onPick: (id: string) => void;
}) {
  const ids = m.lessons.map((l) => l.id);
  const finished = ids.filter((id) => done.includes(id)).length;
  const isCurrent = ids.includes(current);
  return (
    <details open={isCurrent} className="ef-fold group">
      <summary className="flex cursor-pointer items-center gap-3 rounded-md py-3">
        <ChevronIcon className="h-4 w-4 flex-none text-[color:var(--dim)] transition-transform group-open:rotate-90" />
        <span className="flex-1 font-medium">{m.title}</span>
        {locked ? (
          <span className="ef-small flex items-center gap-1.5 text-[color:var(--soft)]">
            <LockIcon className="h-4 w-4" />
            Prime
          </span>
        ) : (
          <span className="ef-small ef-num text-[color:var(--soft)]">
            {finished} of {m.lessons.length}
          </span>
        )}
      </summary>
      <ul className="mb-3 grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-1.5 pl-7">
        {ids.map((id, i) => {
          const is = id === current;
          const ready = done.includes(id);
          return (
            <li key={id}>
              <button
                type="button"
                aria-current={is ? "true" : undefined}
                onClick={() => onPick(id)}
                className={`flex min-h-10 w-full items-center justify-between gap-2 rounded-[9px] px-3 text-left transition-colors ${
                  is
                    ? "bg-[linear-gradient(100deg,rgb(240_217_163/0.3),rgb(200_168_101/0.14))] text-[#fff4da]"
                    : "bg-[var(--well)] text-[color:var(--soft)] hover:text-bone"
                }`}
              >
                {m.lessons[i].title}
                {ready && (
                  <>
                    <TickIcon className="h-4 w-4 text-gold-hi" />
                    <span className="sr-only">, finished</span>
                  </>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </details>
  );
}

/** YouTube and Vimeo links are embedded; an .mp4 link plays directly. */
function Video({ url, title }: { url: string; title: string }) {
  const youtube = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/))([\w-]{11})/)?.[1];
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([\da-f]+))?/);
  const embed = youtube
    ? `https://www.youtube-nocookie.com/embed/${youtube}`
    : vimeo
      ? `https://player.vimeo.com/video/${vimeo[1]}${vimeo[2] ? `?h=${vimeo[2]}` : ""}`
      : null;
  if (embed) {
    return <iframe key={embed} src={embed} title={title} className="h-full w-full border-0" allow="fullscreen; picture-in-picture" allowFullScreen />;
  }
  return <video key={url} src={url} controls controlsList="nodownload" className="h-full w-full" />;
}
