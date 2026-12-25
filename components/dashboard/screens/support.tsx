"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { site } from "@/lib/content";
import { accountsReady } from "@/lib/dashboard/config";
import { faq, findAnswer, type Answer } from "@/lib/dashboard/faq";
import { SendIcon } from "../icons";
import { Page, PageHead } from "../ui";

type Line = { from: "member"; text: string } | { from: "help"; answer: Answer | null; text: string };

export function SupportScreen() {
  const [lines, setLines] = useState<Line[]>([]);
  const [text, setText] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [lines]);

  const reply = (question: string, answer: Answer | null) =>
    setLines((l) => [
      ...l,
      { from: "member", text: question },
      {
        from: "help",
        answer,
        text: answer?.answer ?? "I do not have an answer for that. Send it to the team and a person will reply.",
      },
    ]);

  return (
    <Page>
      <PageHead title="Support" lead="Ask about your account, Prime or how a screen works." />
      <div className="mt-6 grid items-start gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section className="ef-well flex h-[34rem] flex-col !p-0" aria-label="Help chat">
          <div ref={list} className="flex-1 overflow-y-auto p-5 [scrollbar-width:thin]" role="log" aria-live="polite">
            <p className="max-w-[44ch] text-[1.0625rem]">Hello. What can we help you with?</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {faq.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    className="min-h-9 rounded-[9px] bg-[var(--lit)] px-3 text-left transition-colors hover:bg-[rgb(255_236_196/0.2)]"
                    onClick={() => reply(a.question, a)}
                  >
                    {a.question}
                  </button>
                </li>
              ))}
            </ul>
            {lines.map((l, i) =>
              l.from === "member" ? (
                <p key={i} className="ml-auto mt-6 w-fit max-w-[80%] rounded-[12px] rounded-br-[4px] bg-[rgb(200_168_101/0.24)] px-3.5 py-2">
                  <span className="sr-only">You: </span>
                  {l.text}
                </p>
              ) : (
                <div key={i} className="mt-3 max-w-[56ch] text-pretty text-[color:var(--soft)]">
                  <p>
                    <span className="sr-only">Elite Forex Hub: </span>
                    {l.text}
                  </p>
                  {l.answer?.link && (
                    <Link href={l.answer.link.href} className="ef-link mt-1.5">
                      {l.answer.link.name}
                    </Link>
                  )}
                  {!l.answer && (
                    <a href={site.whatsappUrl} target="_blank" rel="noreferrer" className="ef-btn mt-3">
                      Message the team
                    </a>
                  )}
                </div>
              ),
            )}
          </div>
          <form
            className="flex gap-2 border-t border-[rgb(255_236_196/0.1)] p-3"
            onSubmit={(e) => {
              e.preventDefault();
              const question = text.trim();
              if (!question) return;
              reply(question, findAnswer(question));
              setText("");
            }}
          >
            <label htmlFor={id} className="sr-only">
              Your question
            </label>
            <input
              id={id}
              className="ef-input"
              placeholder="Type your question"
              maxLength={300}
              autoComplete="off"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <button type="submit" className="ef-btn ef-btn--gold" aria-label="Send">
              <SendIcon />
            </button>
          </form>
        </section>

        <aside>
          <h2 className="ef-h2">Talk to the team</h2>
          <p className="mt-1 text-[color:var(--soft)]">For payments, access, or anything this chat cannot answer.</p>
          <a href={site.whatsappUrl} target="_blank" rel="noreferrer" className="ef-btn mt-4 w-full">
            Message on WhatsApp
          </a>
          <a href={`mailto:${site.email}`} className="ef-btn mt-2 w-full">
            Send an email
          </a>
          <p className="ef-small mt-2 break-all text-center text-[color:var(--soft)]">{site.email}</p>
          {!accountsReady && (
            <p className="ef-small mt-5 text-[color:var(--soft)]">
              The chat answers from a fixed list for now. The AI helper comes later, and it will only answer questions about this site.
            </p>
          )}
        </aside>
      </div>
    </Page>
  );
}
