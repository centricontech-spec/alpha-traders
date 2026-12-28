import { createHash, randomBytes } from "node:crypto";
import { appendFile, open, rename, rm, stat } from "node:fs/promises";
import type { NextRequest } from "next/server";
import { audit, currentUser } from "@/lib/server/auth";
import { accountsOn, one, run } from "@/lib/server/db";
import { ensureVideoDir, sweepVideos, videoPath } from "@/lib/server/videos";

// The admin panel sends a video here in small pieces, so a large file is not lost when the connection drops.

const MAX_PIECE = 6 * 1024 * 1024;
const MAX_VIDEO = 4 * 1024 * 1024 * 1024;

async function staff(request: NextRequest) {
  // Only our own pages may send or remove files
  const from = request.headers.get("sec-fetch-site");
  if (from && from !== "same-origin") return null;
  const user = accountsOn() ? await currentUser() : null;
  return user && user.role !== "member" && user.totp_on ? user : null;
}

const say = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** The same file for the same lesson always gets the same part file, so an upload can carry on. */
function upload(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const lesson = Number(q.get("lesson"));
  const size = Number(q.get("size"));
  const kind = q.get("kind");
  const key = String(q.get("key")).slice(0, 200);
  if (!Number.isInteger(lesson) || lesson < 1 || !Number.isInteger(size) || size < 12 || size > MAX_VIDEO) return null;
  if (kind !== "mp4" && kind !== "webm") return null;
  return { lesson, size, kind, part: `${createHash("sha256").update(`${lesson}:${size}:${key}`).digest("hex").slice(0, 24)}.part` };
}

const held = async (file: string) => (await stat(videoPath(file)).catch(() => null))?.size ?? 0;

export async function GET(request: NextRequest) {
  if (!(await staff(request))) return say({ error: "Sign in again." }, 403);
  const to = upload(request);
  if (!to) return say({ error: "That file cannot be uploaded." }, 400);
  return say({ received: await held(to.part) });
}

/** Is this really an MP4 or WebM? Read from the file, not from its name. */
async function looksRight(file: string, kind: string) {
  const handle = await open(videoPath(file));
  const head = Buffer.alloc(12);
  await handle.read(head, 0, 12, 0);
  await handle.close();
  return kind === "mp4" ? head.toString("ascii", 4, 8) === "ftyp" : head.readUInt32BE(0) === 0x1a45dfa3;
}

export async function PUT(request: NextRequest) {
  const user = await staff(request);
  if (!user) return say({ error: "Sign in again." }, 403);
  const to = upload(request);
  if (!to) return say({ error: "That file cannot be uploaded." }, 400);
  const lesson = await one<{ title: string }>("SELECT title FROM lessons WHERE id = ?", [to.lesson]);
  if (!lesson) return say({ error: "That lesson is gone. Reload the page." }, 404);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_PIECE) return say({ error: "Piece too large." }, 413);
  const piece = Buffer.from(await request.arrayBuffer());
  if (piece.length > MAX_PIECE) return say({ error: "Piece too large." }, 413);

  await ensureVideoDir();
  const have = await held(to.part);
  const offset = Number(request.nextUrl.searchParams.get("offset"));
  if (offset !== have || have + piece.length > to.size) return say({ received: have }, 409);
  try {
    await appendFile(videoPath(to.part), piece);
  } catch (error) {
    console.error("[video] Could not save:", error instanceof Error ? error.message : error);
    return say({ error: "The hosting space could not take the file. Check that the disk is not full." }, 507);
  }
  const received = have + piece.length;
  if (received < to.size) return say({ received });

  if (!(await looksRight(to.part, to.kind))) {
    await rm(videoPath(to.part), { force: true });
    return say({ error: "That is not an MP4 or WebM video." }, 400);
  }
  const file = `${randomBytes(12).toString("hex")}.${to.kind}`;
  await rename(videoPath(to.part), videoPath(file));
  await run(
    "INSERT INTO lesson_videos (lesson_id, file, bytes) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE file = VALUES(file), bytes = VALUES(bytes)",
    [to.lesson, file, to.size],
  );
  await sweepVideos();
  await audit(user, "uploaded a video", lesson.title);
  return say({ received, done: true });
}

export async function DELETE(request: NextRequest) {
  const user = await staff(request);
  if (!user) return say({ error: "Sign in again." }, 403);
  const lesson = Number(request.nextUrl.searchParams.get("lesson")) || 0;
  await run("DELETE FROM lesson_videos WHERE lesson_id = ?", [lesson]);
  await sweepVideos();
  await audit(user, "removed a video", `lesson ${lesson}`);
  return say({ done: true });
}
