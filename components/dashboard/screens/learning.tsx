"use client";

import Link from "next/link";
import { useState } from "react";
import { lessonId, lessonsStore, modules, nextLesson, progress, type Module } from "@/lib/dashboard/lessons";
import { useMember } from "@/lib/dashboard/member";
import { ChevronIcon, LockIcon, PlayIcon, PrimeIcon, TickIcon } from "../icons";
import { Page, PageHead } from "../ui";

export function LearningScreen() {
  const done = lessonsStore.use();
  const { plan } = useMember();
  const [picked, setPicked] = useState<string | null>(null);
  const current = picked ?? nextLesson(done).id;
  const [moduleId, n] = current.split("-");
  const lessonModule = modules.find((m) => m.id === moduleId) ?? modules[0];
  const number = Number(n);
  const locked = lessonModule.prime && plan === "free";
  const finished = done.includes(current);
  const { finished: count, total } = progress(done);

  const toggle = (id: string) => lessonsStore.set((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]));
  const goNext = () => {
    if (!finished) toggle(current);
    if (number < lessonModule.lessons) setPicked(lessonId(lessonModule, number + 1));
    else {
      const after = modules[modules.indexOf(lessonModule) + 1];
      if (after) setPicked(lessonId(after, 1));
    }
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
          <div className="ef-well grid aspect-video place-items-center overflow-hidden !p-6 text-center">
            {locked ? (
              <div className="grid justify-items-center gap-3">
                <LockIcon className="h-8 w-8 text-gold-hi" />
                <p className="max-w-xs text-pretty">This lesson is part of Elite Forex Prime.</p>
                <Link href="/dashboard/prime" className="ef-btn ef-btn--gold">
                  <PrimeIcon />
                  Upgrade to Prime
                </Link>
              </div>
            ) : (
              <div className="grid justify-items-center gap-4">
                <span className="grid h-16 w-16 place-items-center rounded-full bg-gold text-[#17120a]">
                  <PlayIcon className="h-8 w-8" />
                </span>
                <p className="ef-small text-[color:var(--soft)]">Junaid&apos;s recording goes here</p>
              </div>
            )}
          </div>
          <h2 className="mt-4 text-xl font-medium">{lessonModule.title}</h2>
          <p className="ef-dim">
            Lesson {number} of {lessonModule.lessons}
          </p>
          <p className="ef-lead mt-2">{lessonModule.body}</p>
          {!locked && (
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className="ef-btn ef-btn--gold" onClick={goNext}>
                {finished ? "Next lesson" : "Finish and go to the next"}
              </button>
              {finished && (
                <button type="button" className="ef-btn ef-btn--quiet" onClick={() => toggle(current)}>
                  Mark as not finished
                </button>
              )}
            </div>
          )}
        </section>

        <div className="ef-rows">
          {modules.map((m) => (
            <ModuleRow
              key={m.id}
              module={m}
              current={current}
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
  const ids = Array.from({ length: m.lessons }, (_, i) => lessonId(m, i + 1));
  const finished = ids.filter((id) => done.includes(id)).length;
  const isCurrent = ids.includes(current);
  return (
    <details open={isCurrent} className="group">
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
            {finished} of {m.lessons}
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
                Lesson {i + 1}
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
