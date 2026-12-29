"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { site } from "@/lib/content";
import { myTickets, writeToTeam, type Ticket } from "@/app/actions/support";
import { findAnswer, greeting, handover, topics, type Answer } from "@/lib/dashboard/faq";
import { useSite } from "@/lib/dashboard/site-data";
import { SendIcon } from "../icons";
import { Page, PageHead } from "../ui";

type Line =
  | { from: "member"; text: string }
  /** `answer` is a written one from the list. `ai` marks a reply the assistant wrote. */
  | { from: "help"; answer: Answer | null; text: string; ai?: boolean };

export function SupportScreen() {
  const [lines, setLines] = useState<Line[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  const { faq } = useSite();

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [lines, busy]);

  const reply = (question: string, answer: Answer) =>
    setLines((l) => [...l, { from: "member", text: question }, { from: "help", answer, text: answer.answer }]);

  // A typed question goes to the assistant. If it cannot answer, the written answers still work.
  const ask = async (question: string) => {
    const history = lines.slice(-6).map(({ from, text }) => ({ from, text }));
    setLines((l) => [...l, { from: "member", text: question }]);
    setBusy(true);
    let written = "";
    let limit = "";
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question, history }),
      });
      const data = (await res.json()) as { ok: boolean; text?: string; error?: string };
      if (data.ok) written = data.text ?? "";
      else if (res.status === 429 && data.error) limit = `${data.error} `;
    } catch {
      // No connection, or a reply that cannot be read
    }
    const found = written ? null : findAnswer(question, [...topics, ...faq]);
    const fallback = found ? found.answer : limit ? `${limit}Send it to the team and a person will reply.` : handover;
    setLines((l) => [...l, { from: "help", answer: found, text: written || fallback, ai: Boolean(written) }]);
    setBusy(false);
  };

  return (
    <Page>
      <PageHead title="Support" lead="Ask about the community, mentorship, payments or basic trading." />
      <div className="mt-6 grid items-start gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section className="ef-well flex h-[34rem] flex-col !p-0" aria-label="Help chat">
          <div ref={list} className="flex-1 overflow-y-auto p-5 [scrollbar-width:thin]" role="log" aria-live="polite">
            <p className="max-w-[52ch] text-pretty text-[1.0625rem]">{greeting}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {topics.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    className="min-h-9 rounded-[9px] bg-[var(--lit)] px-3 text-left transition-colors hover:bg-[rgb(255_236_196/0.2)]"
                    disabled={busy}
                    onClick={() => reply(a.question, a)}
                  >
                    {a.question}
                  </button>
                </li>
              ))}
            </ul>
            {lines.map((l, i) =>
              l.from === "member" ? (
                <p key={i} className="ef-swap ml-auto mt-6 w-fit max-w-[80%] rounded-[12px] rounded-br-[4px] bg-[rgb(212_170_80/0.24)] px-3.5 py-2">
                  <span className="sr-only">You: </span>
                  {l.text}
                </p>
              ) : (
                <div key={i} className="ef-swap mt-3 max-w-[56ch] text-pretty text-[color:var(--soft)]">
                  <p className="whitespace-pre-wrap break-words">
                    <span className="sr-only">Elite Forex Hub: </span>
                    {l.text}
                  </p>
                  {l.answer?.link &&
                    (l.answer.link.href.startsWith("http") ? (
                      <a href={l.answer.link.href} target="_blank" rel="noreferrer" className="ef-btn mt-3">
                        {l.answer.link.name}
                      </a>
                    ) : (
                      <Link href={l.answer.link.href} className="ef-link mt-1.5">
                        {l.answer.link.name}
                      </Link>
                    ))}
                  {l.ai && <p className="ef-dim ef-small mt-1">AI can be wrong. This is not financial advice.</p>}
                  {!l.answer && !l.ai && (
                    <a href={site.whatsappUrl} target="_blank" rel="noreferrer" className="ef-btn mt-3">
                      Message the team
                    </a>
                  )}
                </div>
              ),
            )}
            {busy && (
              <p className="ef-dim mt-3" role="status">
                Writing a reply…
              </p>
            )}
          </div>
          <form
            className="flex gap-2 border-t border-[rgb(255_236_196/0.1)] p-3"
            onSubmit={(e) => {
              e.preventDefault();
              const question = text.trim();
              if (!question || busy) return;
              setText("");
              void ask(question);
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
            <button type="submit" className="ef-btn ef-btn--gold" aria-label="Send" disabled={busy}>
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
        </aside>
      </div>
      <Messages />
    </Page>
  );
}

/** Messages to a person on the team, and their replies */
function Messages() {
  const [tickets, setTickets] = useState<Ticket[] | null>(null);
  useEffect(() => {
    myTickets().then(setTickets).catch(() => setTickets([]));
  }, []);
  return (
    <section className="mt-9 max-w-3xl" aria-label="Messages to the team">
      <h2 className="ef-h2">Send the team a message</h2>
      <p className="mt-1 text-[color:var(--soft)]">Their reply shows here.</p>
      <Compose label="Your message" onSent={setTickets} />
      {tickets?.map((t) => (
        <details key={t.id} className="ef-well mt-3">
          <summary className="flex cursor-pointer justify-between gap-4">
            <span className="min-w-0 truncate">{t.subject}</span>
            <span className="ef-small flex-none text-[color:var(--soft)]">
              {t.status === "answered" ? "Answered" : t.status === "closed" ? "Closed" : "Waiting for a reply"}
            </span>
          </summary>
          <ul className="ef-rows mt-3">
            {t.messages.map((m) => (
              <li key={m.id} className="py-2.5">
                <p className="ef-small text-[color:var(--soft)]">{m.staff ? "Elite Forex Hub" : "You"}</p>
                <p className="whitespace-pre-wrap break-words">{m.body}</p>
              </li>
            ))}
          </ul>
          <Compose label="Reply" ticket={t.id} onSent={setTickets} />
        </details>
      ))}
    </section>
  );
}

function Compose({ label, ticket, onSent }: { label: string; ticket?: number; onSent: (tickets: Ticket[]) => void }) {
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const id = useId();
  return (
    <form
      className="mt-3 grid justify-items-start gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const result = await writeToTeam({ ticket, body }).catch(() => ({ error: "That did not send. Try again.", tickets: undefined }));
        setBusy(false);
        setError(result.error ?? "");
        if (result.tickets) {
          setBody("");
          onSent(result.tickets);
        }
      }}
    >
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <textarea id={id} className="ef-input" placeholder={label} maxLength={2000} required value={body} onChange={(e) => setBody(e.target.value)} />
      <p role="alert" className="ef-error empty:hidden">
        {error}
      </p>
      <button type="submit" className="ef-btn" disabled={busy}>
        Send
      </button>
    </form>
  );
}
