import "server-only";
import { mkdir, readdir, rm, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { rows } from "./db";

/**
 * Lesson videos are files on the hosting space, outside the app's own folder, which every deploy replaces.
 * VIDEO_DIR moves them elsewhere.
 */
export const videoDir = () => process.env.VIDEO_DIR || path.join(/* turbopackIgnore: true */ os.homedir(), "elite-forex-videos");

export const videoPath = (file: string) => path.join(/* turbopackIgnore: true */ videoDir(), path.basename(file));

export async function ensureVideoDir() {
  await mkdir(videoDir(), { recursive: true });
}

/** Removes video files no lesson uses any more, and uploads abandoned for over a day. Other files are left alone. */
export async function sweepVideos() {
  const names = await readdir(videoDir()).catch(() => [] as string[]);
  const used = new Set((await rows<{ file: string }>("SELECT file FROM lesson_videos")).map((v) => v.file));
  for (const name of names) {
    if (/^[a-f0-9]{24}\.(mp4|webm)$/.test(name)) {
      if (!used.has(name)) await rm(videoPath(name), { force: true });
    } else if (/^[a-f0-9]{24}\.part$/.test(name)) {
      const info = await stat(videoPath(name)).catch(() => null);
      if (info && Date.now() - info.mtimeMs > 86_400_000) await rm(videoPath(name), { force: true });
    }
  }
}
