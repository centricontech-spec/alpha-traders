import type { PairId } from "./pairs";
import { createStore } from "./store";

export type Trade = {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  pair: PairId;
  side: "buy" | "sell";
  entry: number;
  stop: number;
  exit: number;
  note: string;
};

/** The member's trades. Kept in this browser until accounts and the database exist. */
export const journalStore = createStore<Trade[]>("ef-journal", []);

/** The result in R: how many times the risked amount was won or lost. */
export function result(t: Pick<Trade, "side" | "entry" | "stop" | "exit">) {
  const risk = Math.abs(t.entry - t.stop);
  const move = t.side === "buy" ? t.exit - t.entry : t.entry - t.exit;
  return risk > 0 ? move / risk : 0;
}

export const showR = (r: number) => `${r > 0.004 ? "+" : r < -0.004 ? "\u2212" : ""}${Math.abs(r).toFixed(2)}R`;

export function summary(trades: Trade[]) {
  const results = trades.map(result);
  const total = results.reduce((a, b) => a + b, 0);
  // A trade closed at the entry reads 0.00R. It is neither a win nor a loss, so the win rate leaves it out.
  const won = results.filter((r) => r > 0.004).length;
  const lost = results.filter((r) => r < -0.004).length;
  const winRate = won + lost ? Math.round((won / (won + lost)) * 100) : null;
  return { count: trades.length, total, won, lost, winRate, average: trades.length ? total / trades.length : 0 };
}

/** Oldest first; trades of one day keep the order they were written in. */
export const inOrder = (trades: Trade[]) => trades.toSorted((a, b) => a.date.localeCompare(b.date));

const s = (date: string, pair: PairId, side: "buy" | "sell", entry: number, stop: number, exit: number, note: string, i: number): Trade => ({
  id: `sample-${i}`,
  date,
  pair,
  side,
  entry,
  stop,
  exit,
  note,
});

/** Made-up trades, so the screen can be seen with something in it. Wins and losses, like a real month. */
export const sampleTrades: Trade[] = [
  s("2026-12-01", "XAUUSD", "sell", 3702, 3712, 3712, "Sold before the retest. Too early.", 1),
  s("2026-12-02", "EURUSD", "buy", 1.0812, 1.0792, 1.0792, "Against the trend.", 2),
  s("2026-12-03", "XAUUSD", "sell", 3695, 3704, 3677, "Waited for the 1 hour close.", 3),
  s("2026-12-07", "GBPUSD", "sell", 1.2904, 1.2929, 1.2874, "Clean break at the London open.", 4),
  s("2026-12-08", "XAUUSD", "buy", 3668, 3658, 3658, "Against the trend again.", 5),
  s("2026-12-10", "XAUUSD", "buy", 3655, 3645, 3645, "Tried to win back the last loss.", 6),
  s("2026-12-11", "EURUSD", "sell", 1.0774, 1.0794, 1.075, "Closed at the low of the day before.", 7),
  s("2026-12-14", "XAUUSD", "sell", 3690, 3699, 3676.5, "Lower high after New York opened.", 8),
  s("2026-12-15", "GBPUSD", "sell", 1.2851, 1.2871, 1.2859, "Closed early before the news.", 9),
  s("2026-12-17", "EURUSD", "sell", 1.0728, 1.0746, 1.0746, "Held it through the news. Not again.", 10),
  s("2026-12-18", "XAUUSD", "sell", 3672, 3681, 3653, "Followed the plan to the target.", 11),
];
