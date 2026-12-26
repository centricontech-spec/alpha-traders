import { GoogleGenAI } from "@google/genai";
import type { NextRequest } from "next/server";
import { connection } from "next/server";
import { currentUser, isPrime } from "@/lib/server/auth";
import { getSettings } from "@/lib/server/content";
import { accountsOn } from "@/lib/server/db";
import type { ChartReading } from "@/lib/dashboard/sample";
import { consumeUsage, getUsage } from "@/lib/live/rate-limit";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 6 * 1024 * 1024;
const MODELS = ["gemini-helium", "gemini-3.5-flash-lite"] as const;

const READING_SCHEMA = {
  type: "object",
  properties: {
    isChart: {
      type: "boolean",
      description: "True only if the uploaded image is a financial price chart (candlesticks, bars, or line chart).",
    },
    notChartReason: {
      type: "string",
      description: "Short plain-English message when isChart is false, asking for a trading chart screenshot.",
    },
    pair: {
      type: "string",
      description: "Instrument symbol visible on the chart, e.g. 'XAU/USD', 'EUR/USD', 'GBP/USD', or 'Unknown pair' if not readable.",
    },
    timeframe: {
      type: "string",
      description: "Chart timeframe in plain words, e.g. '15 minutes', '1 hour', '4 hours', '1 day', or 'Unknown timeframe'.",
    },
    bias: {
      type: "string",
      enum: ["Bullish", "Bearish", "Unclear"],
      description: "Overall directional bias on the visible timeframe.",
    },
    sure: {
      type: "string",
      enum: ["Low", "Medium", "High"],
      description: "Confidence level in the bias based on chart clarity and structure.",
    },
    why: {
      type: "array",
      items: { type: "string" },
      minItems: 2,
      maxItems: 4,
      description: "2 to 4 short, plain-English sentences explaining the market structure, trend, and momentum visible in the candles.",
    },
    levels: {
      type: "array",
      minItems: 2,
      maxItems: 4,
      items: {
        type: "object",
        properties: {
          price: {
            type: "string",
            description: "Exact price level read from the right-hand axis (formatted cleanly, e.g. '3,740' or '1.0820').",
          },
          name: {
            type: "string",
            description: "Short label like 'First resistance', 'Support', 'Next support', or 'Swing high'.",
          },
          note: {
            type: "string",
            description: "Short plain-English note (under 10 words) explaining why this level matters.",
          },
        },
        required: ["price", "name", "note"],
      },
      description: "2 to 4 key price levels visible on the chart.",
    },
    changes: {
      type: "string",
      description: "One clear sentence describing what candle close or price break would invalidate this view.",
    },
  },
  required: ["isChart", "pair", "timeframe", "bias", "sure", "why", "levels", "changes"],
};

const SYSTEM_INSTRUCTION = [
  "You are an educational price-action analyst for Elite Forex Hub.",
  "Analyze the uploaded trading chart screenshot and return a calm, plain-English second opinion.",
  "Rules:",
  "- If the image is NOT a financial/trading chart, set isChart to false and explain briefly in notChartReason.",
  "- Read the pair/symbol and timeframe directly from the chart header if visible; never invent prices that do not match the visible price axis.",
  "- Keep every sentence short, clear, and beginner-friendly. Avoid hype, guarantees, or financial advice.",
  "- If price is choppy, ranging, or the chart is unreadable, choose bias 'Unclear' and sure 'Low'.",
  "- For levels, read actual numbers from the chart's price axis (2 to 4 levels).",
].join("\n");

type RawModelOutput = ChartReading & {
  isChart: boolean;
  notChartReason?: string;
};

/** The signed-in member who is asking. The plan never comes from the request. */
async function caller() {
  if (!accountsOn()) return null;
  const user = await currentUser();
  if (!user) return null;
  const { checks } = await getSettings();
  const plan = isPrime(user.prime_until) ? "prime" : "free";
  return { plan, limit: checks[plan], key: `user-${user.id}` } as const;
}

const signInFirst = () => Response.json({ ok: false, error: "Sign in to check a chart." }, { status: 401 });

function getApiKey(): string {
  return (process.env.geminikey || process.env.GEMINI_API_KEY || "").trim();
}

function sanitizeReading(raw: RawModelOutput): ChartReading {
  const bias = raw.bias === "Bullish" || raw.bias === "Bearish" || raw.bias === "Unclear" ? raw.bias : "Unclear";
  const sure = raw.sure === "Low" || raw.sure === "Medium" || raw.sure === "High" ? raw.sure : "Low";
  const why = Array.isArray(raw.why)
    ? raw.why.map((s) => String(s).trim()).filter(Boolean).slice(0, 4)
    : [];
  const levels = Array.isArray(raw.levels)
    ? raw.levels
        .filter((l) => l && typeof l.price === "string" && typeof l.name === "string")
        .map((l) => ({
          price: String(l.price).trim(),
          name: String(l.name).trim(),
          note: String(l.note ?? "").trim(),
        }))
        .filter((l) => l.price && l.name)
        .slice(0, 4)
    : [];

  return {
    pair: String(raw.pair || "Chart").trim(),
    timeframe: String(raw.timeframe || "Visible timeframe").trim(),
    bias,
    sure,
    why: why.length ? why : ["Price structure is mixed on this screenshot."],
    levels,
    changes: String(raw.changes || "A clean break past the nearest support or resistance would shift this view.").trim(),
  };
}

export async function GET() {
  await connection();
  const who = await caller();
  if (!who) return signInFirst();
  const usage = await getUsage(who.key, who.limit);
  const configured = Boolean(getApiKey());
  return Response.json({ ok: true, configured, usage });
}

export async function POST(req: NextRequest) {
  await connection();

  const apiKey = getApiKey();
  if (!apiKey) {
    return Response.json(
      { ok: false, error: "Gemini API key is not configured. Add `geminikey` to your .env file." },
      { status: 503 },
    );
  }

  if (!(await currentUser())) return signInFirst();

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ ok: false, error: "Send the chart screenshot as multipart/form-data." }, { status: 400 });
  }

  const file = form.get("image");
  if (!(file instanceof File)) {
    return Response.json({ ok: false, error: "Please attach a chart image." }, { status: 400 });
  }

  const mimeType = file.type || "image/jpeg";
  if (!ALLOWED_TYPES.has(mimeType)) {
    return Response.json(
      { ok: false, error: "Please upload a PNG, JPEG, or WebP screenshot." },
      { status: 400 },
    );
  }

  if (file.size === 0 || file.size > MAX_BYTES) {
    return Response.json(
      { ok: false, error: "Screenshot must be smaller than 6 MB." },
      { status: 400 },
    );
  }

  const who = await caller();
  if (!who) return signInFirst();
  const { plan, limit, key: clientKey } = who;

  // Check quota before calling Gemini (only consume on successful chart analysis)
  const currentUsage = await getUsage(clientKey, limit);
  if (!currentUsage.unlimited && currentUsage.remaining <= 0) {
    return Response.json(
      {
        ok: false,
        code: "LIMIT_REACHED",
        error: `You used all ${limit} chart ${limit === 1 ? "check" : "checks"} for today. Come back tomorrow${plan === "free" ? " or upgrade to Prime for more" : ""}.`,
        usage: currentUsage,
      },
      { status: 429 },
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const base64 = buffer.toString("base64");

  const client = new GoogleGenAI({ apiKey });
  let outputText: string | null = null;
  let usedModel: string = MODELS[0];
  let lastError: unknown = null;

  for (const model of MODELS) {
    try {
      const interaction = await client.interactions.create({
        model,
        store: false,
        system_instruction: SYSTEM_INSTRUCTION,
        generation_config: {
          thinking_level: "low",
        },
        input: [
          {
            type: "text",
            text: "Analyze this trading chart screenshot. Read the pair, timeframe, trend bias, confidence, key price levels from the axis, concise reasons, and invalidation condition.",
          },
          {
            type: "image",
            data: base64,
            mime_type: mimeType as "image/jpeg" | "image/png" | "image/webp",
          },
        ],
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: READING_SCHEMA,
        },
      });

      if (interaction.output_text) {
        outputText = interaction.output_text;
        usedModel = model;
        break;
      }
    } catch (err) {
      lastError = err;
      console.error(`[analyze] ${model} failed:`, err instanceof Error ? err.message : err);
    }
  }

  if (!outputText) {
    const msg = lastError instanceof Error ? lastError.message : "Could not reach the AI model.";
    const isQuota = /429|RESOURCE_EXHAUSTED|quota/i.test(msg);
    return Response.json(
      {
        ok: false,
        error: isQuota
          ? "The AI analyzer is busy right now (free-tier rate limit). Please wait a minute and try again."
          : "Could not analyze this screenshot right now. Please try again.",
      },
      { status: isQuota ? 429 : 502 },
    );
  }

  let parsed: RawModelOutput;
  try {
    parsed = JSON.parse(outputText) as RawModelOutput;
  } catch {
    return Response.json(
      { ok: false, error: "The AI returned an unreadable answer. Please try again." },
      { status: 502 },
    );
  }

  if (!parsed.isChart) {
    return Response.json(
      {
        ok: false,
        code: "NOT_A_CHART",
        error: parsed.notChartReason || "This picture does not look like a trading chart. Upload a candlestick or price chart screenshot.",
        usage: currentUsage,
      },
      { status: 422 },
    );
  }

  const nextUsage = await consumeUsage(clientKey, limit);
  const reading = sanitizeReading(parsed);

  return Response.json({
    ok: true,
    model: usedModel,
    reading,
    usage: {
      day: nextUsage.day,
      used: nextUsage.used,
      limit: nextUsage.limit,
      remaining: nextUsage.remaining,
      unlimited: nextUsage.unlimited,
    },
  });
}
