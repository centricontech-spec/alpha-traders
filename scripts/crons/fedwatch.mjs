#!/usr/bin/env node
import { runFedWatchJob } from "../../lib/live/jobs/fedwatch.mjs";

try {
  const res = await runFedWatchJob();
  console.log(`[cron:fedwatch] OK — ${res.meetingsCount} meetings (${res.source}) saved to ${res.file}`);
} catch (err) {
  console.error(`[cron:fedwatch] FAILED — ${err instanceof Error ? err.message : err}`);
  process.exitCode = 1;
}
