#!/usr/bin/env node
import { runAllJobs } from "../../lib/live/jobs/index.mjs";

const summary = await runAllJobs();
for (const [name, r] of Object.entries(summary.results)) {
  if (r.ok) {
    console.log(`[cron:${name}] OK (${r.ms}ms) -> ${r.file}`);
  } else {
    console.error(`[cron:${name}] FAILED (${r.ms}ms) -> ${r.error}`);
  }
}
if (!summary.ok) process.exitCode = 1;
