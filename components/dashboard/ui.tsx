"use client";

import Link from "next/link";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { DownIcon, LockIcon, PrimeIcon, UpIcon } from "./icons";
import { useMember } from "@/lib/dashboard/member";
import { useSlider } from "./slider";

/** Every screen sits in one of these. On a wide window it scrolls inside the glass. */
export function Page({ children, fill = false }: { children: React.ReactNode; fill?: boolean }) {
  return <div className={`ef-page ${fill ? "ef-page--fill" : ""}`}>{children}</div>;
}

export function PageHead({
  title,
  lead,
  children,
}: {
  title: string;
  lead?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div>
        <h1 className="ef-h1">{title}</h1>
        {lead && <p className="ef-lead mt-1.5">{lead}</p>}
      </div>
      {children}
    </header>
  );
}

/** A dark tile for something you look at: a chart, a gauge, a video. */
export function Well({
  title,
  aside,
  children,
  className = "",
  as: Tag = "section",
}: {
  title?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  as?: "section" | "div";
}) {
  const id = useId();
  return (
    <Tag className={`ef-well ${className}`} aria-labelledby={title ? id : undefined}>
      {title && (
        <div className="ef-well-head">
          <h2 id={id} className="ef-h2">
            {title}
          </h2>
          {aside}
        </div>
      )}
      {children}
    </Tag>
  );
}

export const Sample = ({ text = "Sample" }: { text?: string }) => <span className="ef-sample">{text}</span>;

/** A choice between a few options. Real radio buttons, so arrow keys work. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className = "",
}: {
  label: string;
  value: T;
  options: readonly { id: T; name: React.ReactNode; title?: string }[];
  onChange: (value: T) => void;
  className?: string;
}) {
  const name = useId();
  const box = useSlider<HTMLFieldSetElement>("[data-on]", value);
  return (
    <fieldset ref={box} className={`ef-seg ${className}`}>
      <legend className="sr-only">{label}</legend>
      {options.map((o) => (
        <label key={o.id} title={o.title} data-on={o.id === value || undefined}>
          <input
            type="radio"
            name={name}
            value={o.id}
            checked={o.id === value}
            onChange={() => onChange(o.id)}
            aria-label={o.title}
          />
          {o.name}
        </label>
      ))}
    </fieldset>
  );
}

export function Change({ value }: { value: number }) {
  const up = value >= 0;
  const Icon = up ? UpIcon : DownIcon;
  return (
    <span className={up ? "ef-up" : "ef-down"}>
      <Icon className="mr-0.5 inline h-3.5 w-3.5 align-[-0.12em]" />
      <span className="ef-num">
        {up ? "+" : "\u2212"}
        {Math.abs(value).toFixed(2)}%
      </span>
    </span>
  );
}

export function Switch({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className="ef-switch" onClick={() => onChange(!on)} />
  );
}

/** Shows its content to Prime members. Everyone else sees an example, softly out of focus, and how to open it. */
export function PrimeOnly({
  title,
  text,
  example,
  children,
}: {
  title: string;
  text: string;
  /** Says what the blurred example is, such as "Example with sample trades" */
  example: string;
  children: React.ReactNode;
}) {
  const { plan } = useMember();
  if (plan === "prime") return children;
  return (
    <div className="ef-locked">
      <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-4">
        <div className="min-w-0 flex-1 basis-80">
          <h2 className="flex items-center gap-2 text-xl font-medium">
            <LockIcon className="h-5 w-5 flex-none text-gold-hi" />
            {title}
          </h2>
          <p className="ef-lead mt-1">{text}</p>
        </div>
        <Link href="/dashboard/prime" className="ef-btn ef-btn--gold">
          <PrimeIcon />
          Upgrade to Prime
        </Link>
      </div>
      <p className="ef-small mb-3 text-[color:var(--soft)]">{example}</p>
      <div inert aria-hidden="true">
        {children}
      </div>
    </div>
  );
}

/** The size of an element in pixels, so charts can be drawn at their real size. */
export function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const watch = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize((s) => (Math.abs(s.w - width) < 0.5 && Math.abs(s.h - height) < 0.5 ? s : { w: width, h: height }));
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return [ref, size] as const;
}
