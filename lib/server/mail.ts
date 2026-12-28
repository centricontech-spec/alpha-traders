import "server-only";
import nodemailer from "nodemailer";
import { site } from "@/lib/content";

/** Email is off until a mailbox is given. A Hostinger mailbox works with just these two. */
export const mailOn = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASSWORD);

export async function sendMail(to: string, subject: string, text: string) {
  const port = Number(process.env.SMTP_PORT || 465);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.hostinger.com",
    port,
    secure: port === 465,
    requireTLS: port !== 465 && process.env.SMTP_HOST !== "127.0.0.1",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 30_000,
  });
  await transport.sendMail({ from: { name: site.name, address: process.env.SMTP_USER! }, to, subject, text });
}
