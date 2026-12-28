import "server-only";
import { one, run } from "./db";
import { hashPassword } from "./password.mjs";
import { endAllSessions, newToken, type Role } from "./session";

export type GoogleProfile = { sub: string; email: string; name: string };
export type Account = { id: number; role: Role; blocked: number; totp_on: number };

const fields = "u.id, u.role, u.blocked, u.totp_on";

/** The account for someone Google has identified, made if there is none. */
export async function accountForGoogle({ sub, email, name }: GoogleProfile): Promise<Account> {
  const linked = await one<Account>(`SELECT ${fields} FROM google_accounts g JOIN users u ON u.id = g.user_id WHERE g.sub = ?`, [sub]);
  if (linked) return linked;

  let user = await one<Account>(`SELECT ${fields} FROM users u WHERE u.email = ?`, [email]);
  if (user) {
    const proven = await one("SELECT user_id FROM email_confirmed WHERE user_id = ?", [user.id]);
    // Someone else may have signed up with this address and still know that password. Google shows who owns
    // the address, so the old password and its sessions end. Staff accounts are made by the Owner and keep theirs.
    if (!proven && user.role === "member") {
      await run("UPDATE users SET password_hash = ? WHERE id = ?", [await hashPassword(newToken()), user.id]);
      await endAllSessions(user.id);
    }
  } else {
    await run("INSERT IGNORE INTO users (email, name, password_hash) VALUES (?, ?, ?)", [
      email,
      name.slice(0, 60) || email.split("@")[0].slice(0, 60),
      // Nobody knows it. The team can send a link to set one.
      await hashPassword(newToken()),
    ]);
    user = (await one<Account>(`SELECT ${fields} FROM users u WHERE u.email = ?`, [email]))!;
  }
  await run("INSERT IGNORE INTO google_accounts (user_id, sub) VALUES (?, ?)", [user.id, sub]);
  await run("INSERT IGNORE INTO email_confirmed (user_id) VALUES (?)", [user.id]);
  await run("DELETE FROM email_pending WHERE user_id = ?", [user.id]);
  return user;
}
