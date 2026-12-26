import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import { connection } from "next/server";
import { JOB_ORDER, runAllJobs, runJobByName } from "@/lib/live/jobs/index.mjs";

function isAuthorized(req: NextRequest): boolean {
  const expected = process.env.CRON_SECRET?.trim();
  if (!expected) {
    // Local dev convenience: allow without CRON_SECRET only outside production
    return process.env.NODE_ENV !== "production";
  }

  const authHeader = req.headers.get("authorization") ?? "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const querySecret = req.nextUrl.searchParams.get("secret") ?? "";
  const provided = bearer || querySecret;
  if (!provided) return false;

  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function handle(req: NextRequest) {
  await connection();
  if (!isAuthorized(req)) {
    return Response.json(
      { ok: false, error: "Unauthorized. Set CRON_SECRET and pass Authorization: Bearer <secret> or ?secret=..." },
      { status: 401 },
    );
  }

  const job = (req.nextUrl.searchParams.get("job") ?? "all").toLowerCase();

  try {
    if (job === "all") {
      const summary = await runAllJobs();
      return Response.json(summary, { status: summary.ok ? 200 : 207 });
    }
    if (!JOB_ORDER.includes(job)) {
      return Response.json(
        { ok: false, error: `Unknown job "${job}". Use one of: all, ${JOB_ORDER.join(", ")}` },
        { status: 400 },
      );
    }
    const result = await runJobByName(job);
    return Response.json({ ok: true, result });
  } catch (err) {
    return Response.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }
}

export async function GET(req: NextRequest) {
  return handle(req);
}

export async function POST(req: NextRequest) {
  return handle(req);
}
