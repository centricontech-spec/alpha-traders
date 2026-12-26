#!/usr/bin/env node
import { runSentimentJob } from "../../lib/live/jobs/sentiment.mjs";

try {
  const res = await runSentimentJob();
  console.log(`[cron:sentiment] OK — ${JSON.stringify(res.summary)} saved to ${res.file}`);
} catch (err) {
  console.error(`[cron:sentiment] FAILED — ${err instanceof Error ? err.message : err}`);
  process.exitCode = 1;
}
