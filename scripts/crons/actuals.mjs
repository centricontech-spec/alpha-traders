#!/usr/bin/env node
import { runActualsJob } from "../../lib/live/jobs/actuals.mjs";

try {
  const res = await runActualsJob();
  console.log(`[cron:actuals] OK — ${res.count} released figures filled in`);
} catch (err) {
  console.error(`[cron:actuals] FAILED — ${err instanceof Error ? err.message : err}`);
  process.exitCode = 1;
}
