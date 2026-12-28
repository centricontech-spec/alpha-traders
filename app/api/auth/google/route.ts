import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { accountsOn } from "@/lib/server/db";
import { googleOn, OAUTH_COOKIE } from "@/lib/server/google";
import { newToken } from "@/lib/server/session";
import { siteUrl } from "@/lib/server/site-url";

/** Sends the browser to Google, remembering enough to check what comes back. */
export async function GET() {
  await connection();
  if (!accountsOn() || !googleOn()) return Response.redirect(`${siteUrl()}/login`);
  const state = newToken();
  const verifier = newToken();
  (await cookies()).set(OAUTH_COOKIE, `${state}.${verifier}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1",
    path: "/api/auth/google",
    maxAge: 600,
  });
  const to = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  to.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: `${siteUrl()}/api/auth/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return Response.redirect(to);
}
