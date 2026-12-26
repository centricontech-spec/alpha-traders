#!/usr/bin/env node
import { runFedJob } from "../../lib/live/jobs/fed.mjs";

try {
  const res = await runFedJob();
  console.log(`[cron:fed] OK — rate ${res.rate}, ${res.meetingsCount} meetings saved to ${res.file}`);
} catch (err) {
  console.error(`[cron:fed] FAILED — ${err instanceof Error ? err.message : err}`);
  process.exitCode = 1;
}
