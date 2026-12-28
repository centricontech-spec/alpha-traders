"use server";

import { currentUser } from "@/lib/server/auth";
import { sendConfirmLink } from "@/lib/server/confirm";
import { accountsOn, one, run } from "@/lib/server/db";
import { allowed, callerIp, forget, note } from "@/lib/server/limit";
import { mailOn } from "@/lib/server/mail";
import { checkPassword, hashPassword } from "@/lib/server/password.mjs";
import { createSession, endAllSessions, endSession, passTwoStep, sessionUser, sha, type Role } from "@/lib/server/session";
import { matchStep } from "@/lib/server/totp";

/** `go` is where the browser should load next; `error` is said under the form. */
export type Result = { error?: string; go?: string; done?: string };

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const password = (value: unknown) => (typeof value === "string" ? value.slice(0, 128) : "");
const emailOk = (email: string) => /^\S+@\S+\.\S{2,}$/.test(email);
const closed: Result = { error: "Sign in is not available right now. Try again later." };
const tooMany: Result = { error: "Too many tries. Wait 15 minutes and try again." };
// Compared when no such account exists, so both answers take the same time
const noUser = hashPassword("no such account");

export async function signUp(input: { name: string; email: string; phone: string; password: string; agreed: boolean }): Promise<Result> {
  if (!accountsOn()) return closed;
  const name = text(input.name, 60);
  const email = text(input.email, 120).toLowerCase();
  const phone = text(input.phone, 20);
  const secret = password(input.password);
  if (!name || !emailOk(email) || secret.length < 10 || !input.agreed || (phone && !/^\+?[\d\s()-]{7,20}$/.test(phone))) {
    return { error: "Check the form and try again." };
  }
  const bucket = `signup:${await callerIp()}`;
  if (!(await allowed(bucket, 20))) return tooMany;
  await note(bucket);
  const made = await run("INSERT IGNORE INTO users (email, name, phone, password_hash) VALUES (?, ?, ?, ?)", [
    email,
    name,
    phone,
    await hashPassword(secret),
  ]);
  if (!made.affectedRows) return { error: "There is already an account with this email. Sign in instead." };
  // With a mailbox set up, the account opens only from the link we email
  if (mailOn()) {
    try {
      await sendConfirmLink(made.insertId, email);
    } catch (error) {
      console.error("[mail] Could not send a confirm link:", error instanceof Error ? error.message : error);
      await run("DELETE FROM users WHERE id = ?", [made.insertId]);
      return { error: "We could not send the confirmation email. Check the address and try again." };
    }
    return { done: `We sent a link to ${email}. Open it to finish creating your account. Check spam if you do not see it.` };
  }
  await createSession(made.insertId, true);
  await run("UPDATE users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?", [made.insertId]);
  return { go: "/dashboard" };
}

export async function signIn(input: { email: string; password: string }): Promise<Result> {
  if (!accountsOn()) return closed;
  const email = text(input.email, 120).toLowerCase();
  const secret = password(input.password);
  const byEmail = `login:${email}`;
  const byIp = `login-ip:${await callerIp()}`;
  if (!(await allowed(byEmail, 6)) || !(await allowed(byIp, 30))) return tooMany;

  const user = await one<{ id: number; password_hash: string; role: Role; blocked: number; totp_on: number }>(
    "SELECT id, password_hash, role, blocked, totp_on FROM users WHERE email = ?",
    [email],
  );
  const right = await checkPassword(secret, user?.password_hash ?? (await noUser));
  if (!user || !right) {
    await note(byEmail);
    await note(byIp);
    return { error: "That email and password do not match." };
  }
  if (user.blocked) return { error: "This account is blocked. Message the team." };
  if (mailOn() && (await one("SELECT user_id FROM email_pending WHERE user_id = ?", [user.id]))) {
    const bucket = `confirm:${user.id}`;
    if (!(await allowed(bucket, 3))) return { error: "Confirm your email first. Use the link we sent you." };
    await note(bucket);
    try {
      await sendConfirmLink(user.id, email);
    } catch (error) {
      console.error("[mail] Could not send a confirm link:", error instanceof Error ? error.message : error);
      return { error: "Confirm your email first. We could not send a new link just now, so try again later." };
    }
    return { error: "Confirm your email first. We sent you a new link." };
  }
  await forget(byEmail);
  await endSession();
  await createSession(user.id, !user.totp_on);
  await run("UPDATE users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?", [user.id]);
  if (user.totp_on) return { go: "/login/verify" };
  return { go: user.role === "member" ? "/dashboard" : "/two-step" };
}

export async function signOut(): Promise<Result> {
  if (accountsOn()) await endSession();
  return { go: "/login" };
}

/** The six digits from the authenticator app, at sign in. */
export async function verifyCode(input: { code: string }): Promise<Result> {
  if (!accountsOn()) return closed;
  const user = await sessionUser();
  if (!user?.totp_on) return { go: "/login" };
  const bucket = `code:${user.id}`;
  if (!(await allowed(bucket, 6))) return tooMany;
  if (!(await takeCode(user.id, text(input.code, 12).replace(/\s/g, "")))) {
    await note(bucket);
    return { error: "That code is not right. Use the newest one in your app." };
  }
  await forget(bucket);
  await passTwoStep();
  return { go: user.role === "member" ? "/dashboard" : "/admin" };
}

/** Each code works once. */
async function takeCode(userId: number, code: string) {
  const row = await one<{ totp_secret: string | null; totp_step: number }>("SELECT totp_secret, totp_step FROM users WHERE id = ?", [userId]);
  const step = row?.totp_secret ? matchStep(row.totp_secret, code, Number(row.totp_step)) : null;
  if (step === null) return false;
  const used = await run("UPDATE users SET totp_step = ? WHERE id = ? AND totp_step < ?", [step, userId, step]);
  return used.affectedRows === 1;
}

/** From the link in the confirmation email. A button, so that mail scanners opening the link do nothing. */
export async function confirmEmail(input: { token: string }): Promise<Result> {
  if (!accountsOn()) return closed;
  const bucket = `confirm-ip:${await callerIp()}`;
  if (!(await allowed(bucket, 20))) return tooMany;
  await note(bucket);
  const user = await one<{ id: number; blocked: number; totp_on: number }>(
    `SELECT u.id, u.blocked, u.totp_on FROM email_pending p JOIN users u ON u.id = p.user_id
      WHERE p.token_hash = ? AND p.expires_at > UTC_TIMESTAMP()`,
    [sha(text(input.token, 100))],
  );
  if (!user || user.blocked) return { error: "This link no longer works. Sign in to get a new one." };
  await run("DELETE FROM email_pending WHERE user_id = ?", [user.id]);
  await run("INSERT IGNORE INTO email_confirmed (user_id) VALUES (?)", [user.id]);
  await createSession(user.id, !user.totp_on);
  await run("UPDATE users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?", [user.id]);
  return { go: user.totp_on ? "/login/verify" : "/dashboard" };
}

/** With the one-time link that the team sends. */
export async function resetPassword(input: { token: string; password: string }): Promise<Result> {
  if (!accountsOn()) return closed;
  const secret = password(input.password);
  if (secret.length < 10) return { error: "Use at least 10 characters." };
  const bucket = `reset:${await callerIp()}`;
  if (!(await allowed(bucket, 10))) return tooMany;
  await note(bucket);
  const hash = sha(text(input.token, 100));
  const row = await one<{ user_id: number }>(
    "SELECT user_id FROM password_resets WHERE token_hash = ? AND used = 0 AND expires_at > UTC_TIMESTAMP()",
    [hash],
  );
  const taken = row && (await run("UPDATE password_resets SET used = 1 WHERE token_hash = ? AND used = 0", [hash])).affectedRows === 1;
  if (!row || !taken) return { error: "This link is old or was used already. Ask the team for a new one." };
  await run("UPDATE users SET password_hash = ? WHERE id = ?", [await hashPassword(secret), row.user_id]);
  await run("DELETE FROM sessions WHERE user_id = ?", [row.user_id]);
  // The team handed them this link, so an unconfirmed address no longer holds them out
  await run("DELETE FROM email_pending WHERE user_id = ?", [row.user_id]);
  return { done: "Your password is changed. You can sign in with it now." };
}

export async function updateProfile(input: { name: string; phone: string }): Promise<Result> {
  const user = await currentUser();
  if (!user) return { go: "/login" };
  const name = text(input.name, 60);
  const phone = text(input.phone, 20);
  if (!name) return { error: "Type your name." };
  await run("UPDATE users SET name = ?, phone = ? WHERE id = ?", [name, phone, user.id]);
  return { done: "Changes saved" };
}

export async function changePassword(input: { current: string; next: string }): Promise<Result> {
  const user = await currentUser();
  if (!user) return { go: "/login" };
  const next = password(input.next);
  if (next.length < (user.role === "member" ? 10 : 12)) {
    return { error: `Use at least ${user.role === "member" ? 10 : 12} characters.` };
  }
  const bucket = `password:${user.id}`;
  if (!(await allowed(bucket, 6))) return tooMany;
  const row = await one<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", [user.id]);
  if (!row || !(await checkPassword(password(input.current), row.password_hash))) {
    await note(bucket);
    return { error: "Your current password is not right." };
  }
  await run("UPDATE users SET password_hash = ? WHERE id = ?", [await hashPassword(next), user.id]);
  await endAllSessions(user.id, true);
  return { done: "Password changed" };
}
