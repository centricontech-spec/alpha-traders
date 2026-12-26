import "server-only";
import { headers } from "next/headers";
import { one, run } from "./db";

/** True while there are fewer than `max` entries in the last 15 minutes. */
export async function allowed(bucket: string, max: number) {
  const row = await one<{ n: number }>(
    "SELECT COUNT(*) AS n FROM attempts WHERE bucket = ? AND at > UTC_TIMESTAMP() - INTERVAL 15 MINUTE",
    [bucket.slice(0, 200)],
  );
  return Number(row?.n ?? 0) < max;
}

export async function note(bucket: string) {
  await run("INSERT INTO attempts (bucket) VALUES (?)", [bucket.slice(0, 200)]);
  await run("DELETE FROM attempts WHERE at < UTC_TIMESTAMP() - INTERVAL 1 DAY");
}

export const forget = (bucket: string) => run("DELETE FROM attempts WHERE bucket = ?", [bucket.slice(0, 200)]);

export async function callerIp() {
  const h = await headers();
  // The last entry is the one added by our own proxy; earlier ones can be made up by the caller
  return h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";
}
