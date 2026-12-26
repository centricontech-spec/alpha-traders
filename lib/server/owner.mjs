import { hashPassword } from "./password.mjs";

/** Creates the Owner, or resets that account's password and two-step login. */
export async function saveOwner(db, { email, name, password }) {
  await db.execute(
    `INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, 'owner')
     ON DUPLICATE KEY UPDATE name = VALUES(name), password_hash = VALUES(password_hash), role = 'owner',
       blocked = 0, totp_on = 0, totp_secret = NULL`,
    [email, name, await hashPassword(password)],
  );
  await db.execute("DELETE FROM sessions WHERE user_id = (SELECT id FROM users WHERE email = ?)", [email]);
}
