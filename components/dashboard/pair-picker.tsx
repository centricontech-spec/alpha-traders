"use client";

import { useId, useRef, useState } from "react";
import { pairById, pairGroups, pairs, type Pair, type PairId } from "@/lib/dashboard/pairs";
import { ChevronIcon, CrossIcon } from "./icons";

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Markets whose code, name or group holds what was typed. "gbpusd" finds GBP/USD, "gold" finds XAU/USD. */
function search(query: string): Pair[] {
  const q = plain(query);
  const list = pairGroups.flatMap((g) => pairs.filter((p) => p.group === g));
  return q ? list.filter((p) => [p.id, p.code, p.name, p.group].some((t) => plain(t).includes(q))) : list;
}

/** The button that names the market, and the search that opens from it. */
export function PairPicker({ value, onChange }: { value: PairId; onChange: (id: PairId) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);
  const id = useId();
  const pair = pairById(value);
  const found = search(query);

  const open = () => {
    setQuery("");
    setAt(Math.max(0, search("").findIndex((p) => p.id === value)));
    dialog.current?.showModal();
  };

  const pick = (next: PairId) => {
    onChange(next);
    dialog.current?.close();
  };

  const move = (next: number) => {
    const to = Math.max(0, Math.min(found.length - 1, next));
    setAt(to);
    list.current?.querySelector(`[data-at="${to}"]`)?.scrollIntoView({ block: "nearest" });
  };

  return (
    <>
      <button type="button" className="ef-pick" aria-haspopup="dialog" aria-label={`Market: ${pair.code}. Change`} onClick={open}>
        <span className="ef-pick-code">{pair.code}</span>
        <span className="ef-pick-name">{pair.name}</span>
        <ChevronIcon className="ef-pick-end" />
      </button>
      <dialog
        ref={dialog}
        className="ef-dialog ef-symbols"
        aria-labelledby={`${id}-title`}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id={`${id}-title`} className="text-lg font-medium">
            Choose a market
          </h2>
          <button type="button" className="ef-icon-btn" aria-label="Close" onClick={() => dialog.current?.close()}>
            <CrossIcon />
          </button>
        </div>
        <input
          className="ef-input mt-3"
          type="search"
          placeholder="Search gold, GBPUSD, bitcoin"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={40}
          role="combobox"
          aria-label="Search markets"
          aria-expanded="true"
          aria-controls={`${id}-list`}
          aria-activedescendant={found[at] ? `${id}-${found[at].id}` : undefined}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setAt(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              move(at + (e.key === "ArrowDown" ? 1 : -1));
            } else if (e.key === "Enter") {
              e.preventDefault();
              if (found[at]) pick(found[at].id);
            }
          }}
          autoFocus
        />
        <ul ref={list} id={`${id}-list`} role="listbox" aria-label="Markets" className="ef-symbol-list">
          {found.map((p, i) => (
            <li key={p.id} role="presentation">
              {p.group !== found[i - 1]?.group && (
                <p className="ef-symbol-group" role="presentation">
                  {p.group}
                </p>
              )}
              <button
                type="button"
                id={`${id}-${p.id}`}
                role="option"
                tabIndex={-1}
                data-at={i}
                data-at-cursor={i === at || undefined}
                aria-selected={p.id === value}
                className="ef-symbol"
                onClick={() => pick(p.id)}
                onPointerMove={() => i !== at && setAt(i)}
              >
                <span className="ef-pick-code">{p.code}</span>
                <span className="ef-pick-name">{p.name}</span>
              </button>
            </li>
          ))}
        </ul>
        {!found.length && <p className="ef-dim py-6 text-center">No market matches “{query}”.</p>}
      </dialog>
    </>
  );
}
