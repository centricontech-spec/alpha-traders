#!/usr/bin/env node
import { runAllJobs, runJobByName } from "../../lib/live/jobs/index.mjs";

const MINUTE = 60_000;
const SCHEDULE = [
  { name: "calendar", everyMs: 60 * MINUTE },
  { name: "actuals", everyMs: 10 * MINUTE },
  { name: "fedwatch", everyMs: 30 * MINUTE },
  { name: "sentiment", everyMs: 30 * MINUTE },
  { name: "fed", everyMs: 360 * MINUTE },
];

console.log("[cron:watch] Running initial sync for all jobs...");
const initial = await runAllJobs();
for (const [name, r] of Object.entries(initial.results)) {
  console.log(r.ok ? `  OK ${name} (${r.ms}ms)` : `  ERR ${name}: ${r.error}`);
}

console.log("[cron:watch] Local scheduler active (calendar: 60m, actuals: 10m, fedwatch: 30m, sentiment: 30m, fed: 6h). Press Ctrl+C to stop.");
for (const { name, everyMs } of SCHEDULE) {
  setInterval(async () => {
    try {
      const r = await runJobByName(name);
      console.log(`[${new Date().toISOString()}] OK ${name} (${r.ms}ms)`);
    } catch (err) {
      console.error(`[${new Date().toISOString()}] ERR ${name}: ${err instanceof Error ? err.message : err}`);
    }
  }, everyMs);
}
