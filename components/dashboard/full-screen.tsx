"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Fills the screen with one element. Where the browser has a full screen mode it is used, which also hides
 * the address bar. An iPhone has none for this, so the element is lifted over the page instead.
 * Nothing inside is remounted, so a chart keeps what was drawn on it.
 */
export function useFullScreen<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [full, setFull] = useState(false);

  const leave = () => {
    const el = ref.current;
    if (!el) return;
    if (document.fullscreenElement === el) void document.exitFullscreen();
    if (el.hasAttribute("popover")) {
      if (el.matches(":popover-open")) el.hidePopover();
      el.removeAttribute("popover");
    }
    setFull(false);
  };

  const lift = (el: T) => {
    if (typeof el.showPopover === "function") {
      el.setAttribute("popover", "manual");
      el.showPopover();
    }
    setFull(true);
  };

  const enter = () => {
    const el = ref.current;
    if (!el) return;
    if (document.fullscreenEnabled && el.requestFullscreen) {
      el.requestFullscreen({ navigationUI: "hide" }).then(
        () => setFull(true),
        () => lift(el),
      );
    } else {
      lift(el);
    }
  };

  useEffect(() => {
    if (!full) return;
    const sync = () => {
      const el = ref.current;
      if (el && !el.hasAttribute("popover") && document.fullscreenElement !== el) setFull(false);
    };
    // A lifted element gets no Escape key of its own. A search opened on top of it closes first.
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && ref.current?.hasAttribute("popover") && !ref.current.querySelector("dialog[open]")) leave();
    };
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("keydown", escape);
    };
  });

  return { ref, full, toggle: full ? leave : enter };
}

const Corners = ({ children }: { children: React.ReactNode }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export function FullScreenButton({ full, onClick }: { full: boolean; onClick: () => void }) {
  const label = full ? "Close full screen" : "Full screen";
  return (
    <button type="button" className="ef-full-btn" aria-label={label} title={label} onClick={onClick}>
      <Corners>
        {full ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
      </Corners>
      <span>{full ? "Close" : "Full screen"}</span>
    </button>
  );
}
