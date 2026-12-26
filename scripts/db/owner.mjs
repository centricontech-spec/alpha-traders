// Creates the Owner account, or resets its password and two-step login: npm run db:owner
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import mysql from "mysql2/promise";
import { saveOwner } from "../../lib/server/owner.mjs";

let hidden = false;
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!hidden) process.stdout.write(chunk);
    done();
  },
});
const ask = createInterface({ input: process.stdin, output, terminal: Boolean(process.stdin.isTTY) });
const lines = ask[Symbol.asyncIterator]();
async function question(text, secret = false) {
  process.stdout.write(text);
  hidden = secret;
  const { value = "" } = await lines.next();
  hidden = false;
  if (secret) process.stdout.write("\n");
  return value;
}

const email = (process.env.OWNER_EMAIL || (await question("Owner email: "))).trim().toLowerCase();
const name = (process.env.OWNER_NAME || (await question("Owner name: "))).trim();
const password = process.env.OWNER_PASSWORD || (await question("Password (12 characters or more): ", true));
ask.close();

if (!/^\S+@\S+\.\S{2,}$/.test(email) || !name || password.length < 12) {
  console.error("Give a real email, a name, and a password of at least 12 characters.");
  process.exit(1);
}

const db = await mysql.createConnection(process.env.DATABASE_URL);
await saveOwner(db, { email, name, password });
await db.end();
console.log("Two-step login: run npm run two-step, then add OWNER_TOTP_SECRET and restart the site.");
console.log(`Owner ready: ${email}. Sign in at /login, then set up two-step login.`);
