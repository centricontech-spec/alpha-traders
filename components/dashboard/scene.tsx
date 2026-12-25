"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo } from "react";
import { site } from "@/lib/content";
import { useNow } from "@/lib/dashboard/clock";
import { settingsStore } from "@/lib/dashboard/member";
import { openAt } from "@/lib/dashboard/sessions";
import { Flow, type Light } from "./flow";

/**
 * The gold silk with a slab of glass in front of it. Put one `ef-slab` with `data-glass` inside,
 * and mark its left part with `data-glass-side`.
 */
export function Scene({ view, children }: { view: Pick<Light, "x" | "y">; children: React.ReactNode }) {
  const { motion } = settingsStore.use();
  const now = useNow();
  // How awake the market is: 0 when it is closed, 1 when two big sessions are open together. The gold moves a little more.
  const energy = now === null ? 0.5 : Math.min(1, openAt(now).length * 0.5);
  const light = useMemo(() => ({ x: view.x, y: view.y, energy }), [view.x, view.y, energy]);

  // The front page scrolls smoothly between its sections. Here a new screen starts at the top at once.
  useEffect(() => {
    document.documentElement.style.scrollBehavior = "auto";
    return () => {
      document.documentElement.style.scrollBehavior = "";
    };
  }, []);

  return (
    <div className="ef-scene">
      <Flow light={light} moving={motion} />
      {children}
    </div>
  );
}

export function Brand({ href }: { href: string }) {
  return (
    <Link href={href} className="ef-brand">
      <Image src="/logo-mark.png" alt="" width={513} height={398} priority />
      <span className="ef-long">{site.name}</span>
    </Link>
  );
}
