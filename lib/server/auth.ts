import "server-only";
import { redirect } from "next/navigation";
import { run } from "./db";
import { sessionUser, type SessionUser } from "./session";

// Every page and every action that shows or changes private data starts with one of these.
// Hiding a button is not a check.

/** Signed in, with the two-step code typed when the account has one. */
export async function currentUser() {
  const user = await sessionUser();
  if (!user || (user.totp_on && !user.mfa_ok)) return null;
  return user;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await sessionUser();
  if (!user) redirect("/login");
  if (user.totp_on && !user.mfa_ok) redirect("/login/verify");
  return user;
}

/** Owner or admin, with two-step login set up. */
export async function requireStaff() {
  const user = await requireUser();
  if (user.role === "member") redirect("/dashboard");
  if (!user.totp_on) redirect("/two-step");
  return user;
}

export async function requireOwner() {
  const user = await requireStaff();
  if (user.role !== "owner") redirect("/admin?error=owner");
  return user;
}

export const isPrime = (primeUntil: string | null) => Boolean(primeUntil && primeUntil >= new Date().toISOString().slice(0, 10));

export async function audit(actor: SessionUser, action: string, target = "") {
  await run("INSERT INTO audit_log (actor, action, target) VALUES (?, ?, ?)", [actor.email, action, target.slice(0, 190)]);
}
