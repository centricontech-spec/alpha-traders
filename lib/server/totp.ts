import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

// Two-step login codes from an authenticator app (RFC 6238: 6 digits, 30 seconds).
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function newSecret() {
  return Array.from(randomBytes(32), (b) => ALPHABET[b & 31]).join("");
}

function decode(secret: string) {
  const bytes: number[] = [];
  let bits = 0;
  let value = 0;
  for (const ch of secret) {
    value = (value << 5) | ALPHABET.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((value >>> bits) & 255);
    }
  }
  return Buffer.from(bytes);
}

export function codeAt(secret: string, step: number) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const h = createHmac("sha1", decode(secret)).update(counter).digest();
  const at = h[h.length - 1] & 15;
  return String((h.readUInt32BE(at) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

/** The time step the code belongs to, or null. Steps at or before `after` were used already. */
export function matchStep(secret: string, code: string, after: number) {
  if (!/^\d{6}$/.test(code)) return null;
  const now = Math.floor(Date.now() / 30_000);
  for (const step of [now - 1, now, now + 1]) {
    if (step > after && timingSafeEqual(Buffer.from(codeAt(secret, step)), Buffer.from(code))) return step;
  }
  return null;
}

export const otpauth = (secret: string, email: string) =>
  `otpauth://totp/${encodeURIComponent(`Elite Forex Hub:${email}`)}?secret=${secret}&issuer=${encodeURIComponent("Elite Forex Hub")}`;
