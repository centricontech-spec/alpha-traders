import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { one, run } from "./db";

const COOKIE = "ef_session";
const HOUR = 3_600_000;

export const sha = (text: string) => createHash("sha256").update(text).digest("hex");
export const newToken = () => randomBytes(32).toString("base64url");

export type Role = "member" | "admin" | "owner";

export type SessionUser = {
  id: number;
  email: string;
  name: string;
  phone: string;
  role: Role;
  prime_until: string | null;
  totp_on: number;
  mfa_ok: number;
};

export async function createSession(userId: number, role: Role, mfaOk: boolean) {
  const token = newToken();
  // Staff sessions are short. Members stay signed in for a month.
  const expires = new Date(Date.now() + (role === "member" ? 30 * 24 : 12) * HOUR);
  await run("INSERT INTO sessions (token_hash, user_id, mfa_ok, expires_at) VALUES (?, ?, ?, ?)", [
    sha(token),
    userId,
    mfaOk,
    expires,
  ]);
  await run("DELETE FROM sessions WHERE expires_at < UTC_TIMESTAMP()");
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1",
    path: "/",
    expires,
  });
}

async function tokenHash() {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? sha(token) : null;
}

/** The signed-in user, including one who still has to type the two-step code. */
export const sessionUser = cache(async (): Promise<SessionUser | null> => {
  // The session is checked against the clock, so never ahead of the request
  await connection();
  const hash = await tokenHash();
  if (!hash) return null;
  const user = await one<SessionUser>(
    `SELECT u.id, u.email, u.name, u.phone, u.role, u.prime_until, u.totp_on, s.mfa_ok
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP() AND u.blocked = 0`,
    [hash],
  );
  return user ?? null;
});

export async function passTwoStep() {
  const hash = await tokenHash();
  if (hash) await run("UPDATE sessions SET mfa_ok = 1 WHERE token_hash = ?", [hash]);
}

export async function endSession() {
  const hash = await tokenHash();
  if (hash) await run("DELETE FROM sessions WHERE token_hash = ?", [hash]);
  (await cookies()).delete(COOKIE);
}

/** Signs a user out everywhere, except (optionally) on this device. */
export async function endAllSessions(userId: number, keepCurrent = false) {
  const hash = keepCurrent ? await tokenHash() : null;
  await run("DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?", [userId, hash ?? ""]);
}
