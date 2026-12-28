import { cookies } from "next/headers";
import { connection, type NextRequest } from "next/server";
import { accountsOn, run } from "@/lib/server/db";
import { googleOn, OAUTH_COOKIE } from "@/lib/server/google";
import { accountForGoogle, type GoogleProfile } from "@/lib/server/google-account";
import { allowed, callerIp, note } from "@/lib/server/limit";
import { createSession, endSession } from "@/lib/server/session";
import { siteUrl } from "@/lib/server/site-url";

const go = (path: string) => Response.redirect(`${siteUrl()}${path}`);

/** Trades the code for who this is. It comes straight from Google over https, so it needs no signature check. */
async function profile(code: string, verifier: string): Promise<GoogleProfile | null> {
  const answer = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      code,
      code_verifier: verifier,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: `${siteUrl()}/api/auth/google/callback`,
      grant_type: "authorization_code",
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!answer.ok) return null;
  const token = ((await answer.json()) as { id_token?: string }).id_token?.split(".")[1];
  if (!token) return null;
  const c = JSON.parse(Buffer.from(token, "base64url").toString()) as Record<string, unknown>;
  const fromGoogle = c.iss === "https://accounts.google.com" || c.iss === "accounts.google.com";
  if (!fromGoogle || c.aud !== process.env.GOOGLE_CLIENT_ID || Number(c.exp) * 1000 < Date.now()) return null;
  if (c.email_verified !== true || typeof c.email !== "string" || typeof c.sub !== "string" || c.email.length > 120) return null;
  return { sub: c.sub, email: c.email.toLowerCase(), name: typeof c.name === "string" ? c.name.trim() : "" };
}

export async function GET(request: NextRequest) {
  await connection();
  if (!accountsOn() || !googleOn()) return go("/login");
  const jar = await cookies();
  const [state, verifier] = jar.get(OAUTH_COOKIE)?.value.split(".") ?? [];
  jar.delete({ name: OAUTH_COOKIE, path: "/api/auth/google" });
  const code = request.nextUrl.searchParams.get("code");
  if (!state || !verifier || !code || request.nextUrl.searchParams.get("state") !== state) return go("/login?error=google");

  const bucket = `google:${await callerIp()}`;
  if (!(await allowed(bucket, 30))) return go("/login?error=many");
  await note(bucket);
  const who = await profile(code, verifier).catch(() => null);
  if (!who) return go("/login?error=google");

  const user = await accountForGoogle(who);
  if (user.blocked) return go("/login?error=blocked");
  await endSession();
  await createSession(user.id, !user.totp_on);
  await run("UPDATE users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?", [user.id]);
  // The Owner and admins still need their authenticator code
  if (user.totp_on) return go("/login/verify");
  return go(user.role === "member" ? "/dashboard" : "/two-step");
}
