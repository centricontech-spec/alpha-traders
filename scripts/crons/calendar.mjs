#!/usr/bin/env node
import { runCalendarJob } from "../../lib/live/jobs/calendar.mjs";

try {
  const res = await runCalendarJob();
  console.log(`[cron:calendar] OK — ${res.count} events saved to ${res.file}`);
} catch (err) {
  console.error(`[cron:calendar] FAILED — ${err instanceof Error ? err.message : err}`);
  process.exitCode = 1;
}
