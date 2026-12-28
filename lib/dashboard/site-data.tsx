"use client";

import { createContext, use } from "react";
import type { Answer } from "./faq";
import { faq } from "./faq";
import { checksPerDay, mentorshipPrice, primePrice } from "./config";
import { staticModules, type Module } from "./modules";
import type { Member } from "./member";
import type { Headline } from "./sample";
import { setStoreOwner } from "./store";

/** What the server knows about this visitor and the editable site. */
export type SiteData = {
  member: (Member & { id: number; phone: string; staff: boolean }) | null;
  modules: Module[];
  faq: Answer[];
  headlines: Headline[] | null;
  primePrice: string | null;
  mentorshipPrice: string | null;
  checks: { free: number; prime: number };
};

/** Used by the sign-in pages before anyone is signed in */
export const emptyData: SiteData = {
  member: null,
  modules: staticModules,
  faq,
  headlines: null,
  primePrice,
  mentorshipPrice,
  checks: checksPerDay,
};

const Context = createContext<SiteData>(emptyData);
export const useSite = () => use(Context);

export function SiteProvider({ data, children }: { data: SiteData; children: React.ReactNode }) {
  // Set before any child reads a stored value
  setStoreOwner(data.member ? String(data.member.id) : "");
  return <Context value={data}>{children}</Context>;
}
