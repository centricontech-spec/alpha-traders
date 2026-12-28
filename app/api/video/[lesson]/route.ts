import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import type { NextRequest } from "next/server";
import { currentUser, isPrime } from "@/lib/server/auth";
import { accountsOn, one } from "@/lib/server/db";
import { videoPath } from "@/lib/server/videos";

// The host stops any request after 120 seconds, so a long video goes out in pieces. Players ask for the next one.
const PIECE = 4 * 1024 * 1024;

/** A lesson video, only to someone signed in who may watch it. The address is useless to anyone else. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ lesson: string }> }) {
  const user = accountsOn() ? await currentUser() : null;
  if (!user) return new Response("Sign in to watch this.", { status: 401 });
  const video = await one<{ file: string; prime: number; published: number }>(
    `SELECT v.file, m.prime, m.published FROM lesson_videos v
       JOIN lessons l ON l.id = v.lesson_id JOIN modules m ON m.id = l.module_id WHERE v.lesson_id = ?`,
    [Number((await params).lesson) || 0],
  );
  const staff = user.role !== "member" && Boolean(user.totp_on);
  if (!video || (!video.published && !staff)) return new Response("Not found", { status: 404 });
  if (video.prime && !staff && !isPrime(user.prime_until)) return new Response("This lesson is part of Prime.", { status: 403 });

  const info = await stat(videoPath(video.file)).catch(() => null);
  if (!info) return new Response("Not found", { status: 404 });
  const size = info.size;
  const headers: Record<string, string> = {
    "Content-Type": video.file.endsWith(".webm") ? "video/webm" : "video/mp4",
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, no-store",
    "Content-Disposition": "inline",
    "X-Content-Type-Options": "nosniff",
  };

  const range = request.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  let start = 0;
  let end = size - 1;
  if (range && (range[1] || range[2])) {
    if (range[1]) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(Number(range[2]), size - 1);
    } else {
      start = Math.max(0, size - Number(range[2]));
    }
    if (start > end || start >= size) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    end = Math.min(end, start + PIECE - 1);
    headers["Content-Range"] = `bytes ${start}-${end}/${size}`;
  }
  headers["Content-Length"] = String(end - start + 1);
  const body = request.method === "HEAD" ? null : (Readable.toWeb(createReadStream(videoPath(video.file), { start, end })) as ReadableStream);
  return new Response(body, { status: headers["Content-Range"] ? 206 : 200, headers });
}
