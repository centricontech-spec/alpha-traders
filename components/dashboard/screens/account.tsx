"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { socials } from "@/lib/content";
import { useNow } from "@/lib/dashboard/clock";
import { accountsReady } from "@/lib/dashboard/config";
import { memberStore, settingsStore, useMember, useZone } from "@/lib/dashboard/member";
import { clock, longDate, zoneCity } from "@/lib/dashboard/time";
import { Field } from "../field";
import { OutsideIcon } from "../icons";
import { Page, PageHead, Switch } from "../ui";

const discord = socials.find((s) => s.icon === "discord")?.href ?? "#";
const zones = [
  "Asia/Karachi",
  "Asia/Dubai",
  "Asia/Riyadh",
  "Asia/Kolkata",
  "Asia/Dhaka",
  "Asia/Singapore",
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "America/Toronto",
  "Australia/Sydney",
  "UTC",
];

export function AccountScreen() {
  const member = useMember();
  const prime = member.plan === "prime";
  return (
    <Page>
      <PageHead title="Your account" />
      <div className="mt-6 grid items-start gap-x-14 gap-y-10 lg:grid-cols-2">
        <div className="grid gap-9">
          <Profile />
          <Link href="/login" className="ef-link justify-self-start" onClick={() => memberStore.set((m) => ({ ...m, name: "", email: "" }))}>
            Sign out
          </Link>
        </div>
        <div className="grid gap-9">
          <section>
            <h2 className="ef-h2">Membership</h2>
            <p className="ef-figure mt-2 text-[1.75rem]">{prime ? "Elite Forex Prime" : "Free account"}</p>
            <p className="mt-1 text-[color:var(--soft)]">
              {prime
                ? member.primeUntil
                  ? `Open until ${longDate(Date.parse(member.primeUntil), "UTC")}.`
                  : "The end date of your period will show here."
                : "Prime adds premium lessons, the journal and more chart checks."}
            </p>
            <Link href="/dashboard/prime" className={`ef-btn mt-4 ${prime ? "" : "ef-btn--gold"}`}>
              {prime ? "See what is included" : "Upgrade to Prime"}
            </Link>
          </section>
          <Settings />
          <section>
            <h2 className="ef-h2">Discord</h2>
            <p className="mt-1 text-[color:var(--soft)]">The community, the daily analysis and the news channel are there.</p>
            <a href={discord} target="_blank" rel="noreferrer" className="ef-btn mt-3">
              Open Discord
              <OutsideIcon />
            </a>
          </section>
        </div>
      </div>
    </Page>
  );
}

function Profile() {
  const member = useMember();
  const [draft, setDraft] = useState<{ name: string; email: string } | null>(null);
  const [saved, setSaved] = useState(false);
  const { name, email } = draft ?? member;
  const edit = (next: Partial<{ name: string; email: string }>) => {
    setDraft({ name, email, ...next });
    setSaved(false);
  };
  return (
    <form
      className="grid max-w-md gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        memberStore.set((m) => ({ ...m, name: name.trim(), email: email.trim() }));
        setDraft(null);
        setSaved(true);
      }}
    >
      <h2 className="ef-h2">Your details</h2>
      <Field label="Name" autoComplete="name" maxLength={60} value={name} onChange={(e) => edit({ name: e.target.value })} />
      <Field label="Email" type="email" autoComplete="email" maxLength={120} value={email} onChange={(e) => edit({ email: e.target.value })} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="ef-btn ef-btn--gold">
          Save changes
        </button>
        <Link href="/reset-password" className="ef-btn ef-btn--quiet">
          Change password
        </Link>
        <span role="status" className="text-[color:var(--soft)]">
          {saved && "Changes saved"}
        </span>
      </div>
      {!accountsReady && <p className="ef-small text-[color:var(--soft)]">Until accounts are ready, this is only kept in this browser.</p>}
    </form>
  );
}

function Settings() {
  const { zone, motion } = settingsStore.use();
  const used = useZone();
  const now = useNow();
  const id = useId();
  const list = zone && !zones.includes(zone) ? [zone, ...zones] : zones;
  return (
    <section>
      <h2 className="ef-h2">This device</h2>
      <div className="mt-3 grid gap-4">
        <div className="ef-field max-w-xs">
          <label htmlFor={id}>Time zone</label>
          <select id={id} className="ef-input" value={zone} onChange={(e) => settingsStore.set({ motion, zone: e.target.value })}>
            <option value="">Use the time on this device</option>
            {list.map((z) => (
              <option key={z} value={z}>
                {zoneCity(z)}
              </option>
            ))}
          </select>
          <span className="ef-small text-[color:var(--soft)]">
            {used && now !== null ? `It is ${clock(now, used)} in ${zoneCity(used)}.` : "\u00a0"}
          </span>
        </div>
        <div className="flex max-w-md items-center justify-between gap-6">
          <span>
            Moving background and price line
            <span className="ef-small block text-[color:var(--soft)]">Turn it off to save battery or to stay focused.</span>
          </span>
          <Switch label="Moving background and price line" on={motion} onChange={(next) => settingsStore.set({ zone, motion: next })} />
        </div>
      </div>
    </section>
  );
}
