// npm run two-step
// Makes a new authenticator key for the Owner. Run it on your own computer: the QR code is shown only there.
import { randomBytes } from "node:crypto";
import QRCode from "qrcode";

const secret = Array.from(randomBytes(32), (b) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"[b & 31]).join("");
const issuer = encodeURIComponent("Elite Forex Hub");
const address = `otpauth://totp/${issuer}:Owner?secret=${secret}&issuer=${issuer}`;

console.log("\n1. Scan this with your authenticator app:\n");
console.log(await QRCode.toString(address, { type: "terminal", small: true }));
console.log("2. Add this to the site's environment variables, then restart the site:\n");
console.log(`OWNER_TOTP_SECRET=${secret}\n`);
