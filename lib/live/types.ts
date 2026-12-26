import type { PairId } from "@/lib/dashboard/pairs";
import type { NewsEvent } from "@/lib/dashboard/sample";

export type LiveCalendarData = {
  live: boolean;
  source: string;
  updatedAt: number | null;
  events: NewsEvent[];
};

export type LiveFedMeeting = {
  y: number;
  m: number;
  fromMonth?: number;
  from: number;
  to: number;
};

export type LiveFedData = {
  live: boolean;
  source: string;
  updatedAt: number | null;
  rate: { from: number; to: number };
  effr: number | null;
  effrDate: string | null;
  last: { date: string; text: string };
  statement: string;
  calendar: string;
  fedwatch: string;
  meetings: LiveFedMeeting[];
};

export type LiveFedWatchMeeting = {
  y: number;
  m: number;
  from: number;
  to: number;
  cut: number;
  hold: number;
  raise: number;
  source: string;
};

export type LiveFedWatchData = {
  live: boolean;
  source: string;
  updatedAt: number | null;
  meetings: LiveFedWatchMeeting[];
};

export type LiveSentimentPair = {
  long: number;
  short: number;
  longPositions: number | null;
  shortPositions: number | null;
  avgLongPrice: number | null;
  avgShortPrice: number | null;
};

export type LiveSentimentData = {
  live: boolean;
  source: string;
  updatedAt: number | null;
  pairs: Partial<Record<PairId, LiveSentimentPair>>;
};

export type LiveDashboardPayload = {
  calendar: LiveCalendarData;
  fed: LiveFedData;
  fedwatch: LiveFedWatchData;
  sentiment: LiveSentimentData;
};
