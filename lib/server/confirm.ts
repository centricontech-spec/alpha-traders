import "server-only";
import { run } from "./db";
import { sendMail } from "./mail";
import { newToken, sha } from "./session";
import { siteUrl } from "./site-url";

/** Writes a new confirm link for the account and emails it. Older links stop working. */
export async function sendConfirmLink(userId: number, email: string) {
  const token = newToken();
  await run(
    `INSERT INTO email_pending (user_id, token_hash, expires_at) VALUES (?, ?, UTC_TIMESTAMP() + INTERVAL 1 DAY)
     ON DUPLICATE KEY UPDATE token_hash = VALUES(token_hash), expires_at = VALUES(expires_at)`,
    [userId, sha(token)],
  );
  await sendMail(
    email,
    "Confirm your email",
    `Open this link to finish creating your Elite Forex Hub account:\n\n${siteUrl()}/confirm-email?token=${token}\n\nIt works for 24 hours. If you did not sign up, ignore this email.`,
  );
}
