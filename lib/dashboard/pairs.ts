import { createStore } from "./store";

/**
 * The markets members can pick: the watchlist Junaid trades from, plus EUR/USD.
 * Two of the watchlist (KSE100 and PSX) are left out because TradingView's free widgets do not show them.
 * `tv` is TradingView's name for the symbol. Check a new one in a widget before adding it.
 */
export const pairs = [
  { id: "XAUUSD", group: "Metals and oil", name: "Gold", code: "XAU/USD", tv: "OANDA:XAUUSD", digits: 2 },
  { id: "EURUSD", group: "Forex", name: "Euro", code: "EUR/USD", tv: "FX:EURUSD", digits: 4 },
  { id: "GBPUSD", group: "Forex", name: "British pound", code: "GBP/USD", tv: "FX:GBPUSD", digits: 4 },
  { id: "USDCAD", group: "Forex", name: "Canadian dollar", code: "USD/CAD", tv: "FX:USDCAD", digits: 4 },
  { id: "AUDUSD", group: "Forex", name: "Australian dollar", code: "AUD/USD", tv: "FX:AUDUSD", digits: 4 },
  { id: "NZDUSD", group: "Forex", name: "New Zealand dollar", code: "NZD/USD", tv: "FX:NZDUSD", digits: 4 },
  { id: "XAGUSD", group: "Metals and oil", name: "Silver", code: "XAG/USD", tv: "OANDA:XAGUSD", digits: 3 },
  { id: "USOIL", group: "Metals and oil", name: "US crude oil", code: "USOIL", tv: "TVC:USOIL", digits: 2 },
  { id: "BTCUSD", group: "Crypto", name: "Bitcoin", code: "BTC/USD", tv: "BITSTAMP:BTCUSD", digits: 0 },
  { id: "ETHUSD", group: "Crypto", name: "Ethereum", code: "ETH/USD", tv: "BITSTAMP:ETHUSD", digits: 1 },
  { id: "SPX", group: "US market", name: "S&P 500", code: "SPX500", tv: "FOREXCOM:SPXUSD", digits: 1 },
  { id: "NASDAQ", group: "US market", name: "Nasdaq 100", code: "NAS100", tv: "FOREXCOM:NSXUSD", digits: 1 },
  { id: "NVDA", group: "US market", name: "Nvidia", code: "NVDA", tv: "NASDAQ:NVDA", digits: 2 },
  { id: "TSLA", group: "US market", name: "Tesla", code: "TSLA", tv: "NASDAQ:TSLA", digits: 2 },
  { id: "AVGO", group: "US market", name: "Broadcom", code: "AVGO", tv: "NASDAQ:AVGO", digits: 2 },
  { id: "SPUS", group: "US market", name: "SP Funds S&P 500 Sharia ETF", code: "SPUS", tv: "AMEX:SPUS", digits: 2 },
] as const;

export const pairGroups = ["Forex", "Metals and oil", "Crypto", "US market"] as const;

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
