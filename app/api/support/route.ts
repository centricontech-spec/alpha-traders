import { GoogleGenAI } from "@google/genai";
import type { NextRequest } from "next/server";
import { connection } from "next/server";
import { consumeUsage, getUsage } from "@/lib/live/rate-limit";
import { currentUser, isPrime } from "@/lib/server/auth";
import { accountsOn } from "@/lib/server/db";
import { allowed, note } from "@/lib/server/limit";
import { supportInstruction } from "@/lib/server/support-knowledge";

// The support chat. The assistant has no tools and sees no member data: all it can do is write a reply
// to the person who asked. The limits below are what keep the Gemini key from being run up.

const MODELS = ["gemini-3.5-flash-lite", "gemini-helium"] as const;
/** Questions a day for one member */
const DAILY = { free: 20, prime: 60 };
/** Questions in 15 minutes for one member */
const BURST = 12;
/** Questions a day for all members together. SUPPORT_CHAT_DAILY_CAP changes it. */
const everyone = () => Number(process.env.SUPPORT_CHAT_DAILY_CAP) || 500;

const MAX_QUESTION = 300;
const MAX_TURN = 1200;
const MAX_HISTORY = 6;

type Turn = { from: "member" | "help"; text: string };

const no = (status: number, error: string) => Response.json({ ok: false, error }, { status });

function read(body: unknown): { question: string; history: Turn[] } | null {
  if (!body || typeof body !== "object") return null;
  const { question, history } = body as { question?: unknown; history?: unknown };
  if (typeof question !== "string" || !question.trim() || question.length > MAX_QUESTION) return null;
  const turns = (Array.isArray(history) ? history.slice(-MAX_HISTORY) : [])
    .filter((t): t is Turn => Boolean(t) && (t.from === "member" || t.from === "help") && typeof t.text === "string" && Boolean(t.text.trim()))
    .map((t) => ({ from: t.from, text: t.text.slice(0, MAX_TURN) }));
  return { question: question.trim(), history: turns };
}

const step = (from: Turn["from"], text: string) => ({
  type: from === "member" ? ("user_input" as const) : ("model_output" as const),
  content: [{ type: "text" as const, text }],
});

export async function POST(req: NextRequest) {
  await connection();
  const apiKey = (process.env.geminikey || process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey || !accountsOn()) return no(503, "The assistant is not switched on here.");

  const user = await currentUser();
  if (!user) return no(401, "Sign in to ask the assistant.");

  // Another website cannot send this type with the member's cookie
  if (!req.headers.get("content-type")?.startsWith("application/json")) return no(415, "Send the question as JSON.");
  const asked = read(await req.json().catch(() => null));
  if (!asked) return no(400, `Write a question of up to ${MAX_QUESTION} characters.`);

  const limit = DAILY[isPrime(user.prime_until) ? "prime" : "free"];
  const [mine, all] = await Promise.all([getUsage(`chat-${user.id}`, limit), getUsage("chat-all", everyone())]);
  if (!mine.unlimited && mine.remaining <= 0) return no(429, "You have used all your questions to the assistant for today.");
  if (!all.unlimited && all.remaining <= 0) return no(429, "The assistant has reached its limit for today.");
  if (!(await allowed(`chat:${user.id}`, BURST))) return no(429, "That is a lot of questions at once. Wait a few minutes.");
  await note(`chat:${user.id}`);

  const client = new GoogleGenAI({ apiKey });
  const system = await supportInstruction();
  const input = [...asked.history.map((t) => step(t.from, t.text)), step("member", asked.question)];

  for (const model of MODELS) {
    try {
      const reply = await client.interactions.create(
        {
          model,
          store: false,
          system_instruction: system,
          generation_config: { thinking_level: "low", max_output_tokens: 1500 },
          input,
        },
        { timeout: 30_000 },
      );
      const text = reply.output_text?.replace(/\*\*/g, "").trim();
      if (!text) continue;
      await consumeUsage(`chat-${user.id}`, limit);
      await consumeUsage("chat-all", everyone());
      return Response.json({ ok: true, text: text.slice(0, 2000) });
    } catch (error) {
      console.error(`[support] ${model} failed:`, error instanceof Error ? error.message : error);
    }
  }
  return no(502, "The assistant could not answer just now.");
}
