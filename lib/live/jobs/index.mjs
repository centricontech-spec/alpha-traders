import { runActualsJob } from "./actuals.mjs";
import { runCalendarJob } from "./calendar.mjs";
import { runFedJob } from "./fed.mjs";
import { runFedWatchJob } from "./fedwatch.mjs";
import { runSentimentJob } from "./sentiment.mjs";

export { runActualsJob, runCalendarJob, runFedJob, runFedWatchJob, runSentimentJob };

export const JOB_ORDER = ["calendar", "actuals", "fed", "fedwatch", "sentiment"];

const RUNNERS = {
  calendar: runCalendarJob,
  actuals: runActualsJob,
  fed: runFedJob,
  fedwatch: runFedWatchJob,
  sentiment: runSentimentJob,
};

export async function runJobByName(name) {
  const fn = RUNNERS[name];
  if (!fn) {
    throw new Error(`Unknown cron job "${name}". Valid jobs: ${JOB_ORDER.join(", ")}, all`);
  }
  const started = Date.now();
  const result = await fn();
  return { job: name, ms: Date.now() - started, ...result };
}

export async function runAllJobs() {
  const results = {};
  let ok = true;
  // Run sequentially so fedwatch reads fresh fed.json
  for (const name of JOB_ORDER) {
    const started = Date.now();
    try {
      results[name] = { ...(await RUNNERS[name]()), ms: Date.now() - started };
    } catch (err) {
      ok = false;
      results[name] = {
        ok: false,
        ms: Date.now() - started,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }
  return { ok, ranAt: new Date().toISOString(), results };
}
