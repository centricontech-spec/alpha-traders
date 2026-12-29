import "server-only";
import fs from "node:fs";
import path from "node:path";

// What the support assistant is told: the team's own file, support-instructions.txt, word for word.
// To change what it knows or how it answers, edit that file. Nothing about any member goes in here.
// Its quick buttons and opening message are copied into lib/dashboard/faq.ts, so change those with it.

const FILE = path.join(process.cwd(), "lib", "server", "support-instructions.txt");

/** About this chat window, not about the business, so it is not part of the team's file */
const DISPLAY = `HOW THIS CHAT SHOWS YOUR REPLIES
As plain text. Do not use markdown, bold, headings or tables. Write a list as lines that start with a dash.`;

export function supportInstruction() {
  return `${fs.readFileSync(FILE, "utf8").trim()}\n\n${DISPLAY}`;
}
