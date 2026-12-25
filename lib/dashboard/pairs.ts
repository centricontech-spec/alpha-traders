import { createStore } from "./store";

export const pairs = [
  { id: "XAUUSD", name: "Gold", code: "XAU/USD", tv: "OANDA:XAUUSD", digits: 2 },
  { id: "EURUSD", name: "Euro", code: "EUR/USD", tv: "FX:EURUSD", digits: 4 },
  { id: "GBPUSD", name: "Pound", code: "GBP/USD", tv: "FX:GBPUSD", digits: 4 },
] as const;

export type Pair = (typeof pairs)[number];
export type PairId = Pair["id"];

export const pairById = (id: PairId): Pair => pairs.find((p) => p.id === id) ?? pairs[0];

export const timeframes = [
  { id: "1H", name: "1 hour", minutes: 60, chart: "60", gauge: "1h" },
  { id: "4H", name: "4 hours", minutes: 240, chart: "240", gauge: "4h" },
  { id: "1D", name: "1 day", minutes: 1440, chart: "D", gauge: "1D" },
] as const;

export type Timeframe = (typeof timeframes)[number];
export type TimeframeId = Timeframe["id"];

export const timeframeById = (id: TimeframeId): Timeframe => timeframes.find((t) => t.id === id) ?? timeframes[1];

/** Prices are read in a column, so every price of a pair has the same number of decimals. */
export function price(value: number, pair: Pair) {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: pair.digits,
    maximumFractionDigits: pair.digits,
  });
}

/** What the member is looking at. Kept when they move between screens. */
export const watching = createStore<{ pair: PairId; timeframe: TimeframeId }>("ef-watching", {
  pair: "XAUUSD",
  timeframe: "4H",
});
