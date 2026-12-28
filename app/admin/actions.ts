"use server";

import QRCode from "qrcode";
import { randomBytes } from "node:crypto";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { legalDocs } from "@/lib/legal";
import { audit, requireOwner, requireStaff } from "@/lib/server/auth";
import { CONTENT, getSettings } from "@/lib/server/content";
import { one, rows, run, transaction } from "@/lib/server/db";
import { newSecret, otpauth } from "@/lib/server/totp";
import { sweepVideos } from "@/lib/server/videos";
import { newToken, sha, type SessionUser } from "@/lib/server/session";

// Every action checks the role first. A form can be sent by anyone, whatever the page showed them.

const text = (form: FormData, name: string, max = 200) => String(form.get(name) ?? "").trim().slice(0, max);
const id = (form: FormData, name = "id") => {
  const n = Number(form.get(name));
  return Number.isInteger(n) && n > 0 ? n : 0;
};
const whole = (form: FormData, name: string, max: number) => {
  const n = Number(form.get(name));
  return Number.isInteger(n) && n >= 0 && n <= max ? n : null;
};
const day = (value: string) => (/^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) ? value : "");
const webLink = (value: string) => value === "" || /^https:\/\/\S+$/.test(value) || /^\/(?!\/)\S*$/.test(value);

function back(to: string, key: "ok" | "error", code: string): never {
  redirect(`${to}${to.includes("?") ? "&" : "?"}${key}=${code}`);
}

async function changed(user: SessionUser, action: string, target: string) {
  await audit(user, action, target);
  updateTag(CONTENT);
}

/* ------------------------------------------------------------------ members */

type Target = { id: number; email: string; role: string };

/** The account being changed. Admins may only touch members; only the Owner may touch admins. */
async function target(actor: SessionUser, userId: number) {
  const user = await one<Target>("SELECT id, email, role FROM users WHERE id = ?", [userId]);
  if (!user) back("/admin/users", "error", "missing");
  if (user.role === "owner" || (user.role === "admin" && actor.role !== "owner")) back(`/admin/users/${user.id}`, "error", "owner");
  return user;
}

export async function setBlocked(form: FormData) {
  const actor = await requireStaff();
  const user = await target(actor, id(form));
  const blocked = form.get("blocked") === "1";
  await run("UPDATE users SET blocked = ? WHERE id = ?", [blocked, user.id]);
  if (blocked) await run("DELETE FROM sessions WHERE user_id = ?", [user.id]);
  await audit(actor, blocked ? "blocked account" : "unblocked account", user.email);
  back(`/admin/users/${user.id}`, "ok", "saved");
}

/** A one-time link for choosing a new password, valid for 24 hours. The team sends it to the member. */
export async function makeResetLink(_: { link?: string }, form: FormData): Promise<{ link?: string }> {
  const actor = await requireStaff();
  const user = await target(actor, id(form));
  const token = newToken();
  await run("UPDATE password_resets SET used = 1 WHERE user_id = ?", [user.id]);
  await run("INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, UTC_TIMESTAMP() + INTERVAL 1 DAY)", [
    sha(token),
    user.id,
  ]);
  await audit(actor, "made password link", user.email);
  return { link: `/reset-password?token=${token}` };
}

/** Removes a lost authenticator, so it can be set up again. */
export async function resetTwoStep(form: FormData) {
  const actor = await requireOwner();
  const user = await target(actor, id(form));
  await run("UPDATE users SET totp_on = 0, totp_secret = NULL WHERE id = ?", [user.id]);
  await run("DELETE FROM sessions WHERE user_id = ?", [user.id]);
  await audit(actor, "reset two-step login", user.email);
  back(`/admin/users/${user.id}`, "ok", "saved");
}

/* ------------------------------------------------------------------ Prime and payments: Owner only */

export async function givePrime(form: FormData) {
  const actor = await requireOwner();
  const userId = id(form);
  const to = `/admin/users/${userId}`;
  const days = whole(form, "days", 3660);
  const amount = Number(text(form, "amount", 12) || "0");
  const failed = form.get("status") === "failed";
  if (!days || !Number.isFinite(amount) || amount < 0 || amount > 9_999_999 || (failed && !amount)) back(to, "error", "check");
  const user = await one<Target>("SELECT id, email, role FROM users WHERE id = ?", [userId]);
  if (!user) back("/admin/users", "error", "missing");
  const { currency } = await getSettings();
  await transaction(async (c) => {
    if (!failed) {
      // New days are added after the ones already paid for
      await c.execute(
        `UPDATE users SET prime_until = DATE_ADD(GREATEST(COALESCE(prime_until, UTC_DATE()), UTC_DATE()), INTERVAL ? DAY),
           prime_cancelled = 0 WHERE id = ?`,
        [days, userId],
      );
    }
    if (amount > 0) {
      await c.execute(
        "INSERT INTO payments (user_id, amount, currency, method, reference, status, days, recorded_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [userId, amount, currency, text(form, "method", 40), text(form, "reference", 100), failed ? "failed" : "paid", days, actor.id],
      );
    }
  });
  await audit(actor, failed ? "recorded failed payment" : `gave Prime for ${days} days`, user.email);
  back(to, "ok", "saved");
}

export async function changePrime(form: FormData) {
  const actor = await requireOwner();
  const userId = id(form);
  const user = await one<Target>("SELECT id, email, role FROM users WHERE id = ?", [userId]);
  if (!user) back("/admin/users", "error", "missing");
  const what = text(form, "what", 20);
  if (what === "remove") await run("UPDATE users SET prime_until = NULL, prime_cancelled = 0 WHERE id = ?", [userId]);
  else if (what === "cancel") await run("UPDATE users SET prime_cancelled = 1 WHERE id = ?", [userId]);
  else if (what === "resume") await run("UPDATE users SET prime_cancelled = 0 WHERE id = ?", [userId]);
  else back(`/admin/users/${userId}`, "error", "check");
  await audit(actor, `Prime: ${what}`, user.email);
  back(`/admin/users/${userId}`, "ok", "saved");
}

/** Takes a payment out of the income. Prime access is changed separately. */
export async function markRefunded(form: FormData) {
  const actor = await requireOwner();
  await run("UPDATE payments SET status = 'refunded' WHERE id = ? AND status = 'paid'", [id(form)]);
  await audit(actor, "marked payment refunded", `payment ${id(form)}`);
  back("/admin/payments", "ok", "saved");
}

/* ------------------------------------------------------------------ team: Owner only */

export async function addAdmin(form: FormData) {
  const actor = await requireOwner();
  const email = text(form, "email", 120).toLowerCase();
  const made = await run("UPDATE users SET role = 'admin' WHERE email = ? AND role = 'member' AND blocked = 0", [email]);
  if (!made.affectedRows) back("/admin/team", "error", "noaccount");
  await run("DELETE FROM sessions WHERE user_id = (SELECT id FROM users WHERE email = ?)", [email]);
  await audit(actor, "made admin", email);
  back("/admin/team", "ok", "saved");
}

/** A new authenticator key for one admin. The QR code is shown to the Owner once, to hand over in private. */
export async function makeTwoStep(_: { qr?: string; secret?: string }, form: FormData): Promise<{ qr?: string; secret?: string }> {
  const actor = await requireOwner();
  const user = await one<{ id: number; email: string }>("SELECT id, email FROM users WHERE id = ? AND role = 'admin'", [id(form)]);
  if (!user) return {};
  const secret = newSecret();
  await run("UPDATE users SET totp_secret = ?, totp_on = 1, totp_step = 0 WHERE id = ?", [secret, user.id]);
  await run("DELETE FROM sessions WHERE user_id = ?", [user.id]);
  await audit(actor, "made a two-step code", user.email);
  return { secret, qr: await QRCode.toDataURL(otpauth(secret, user.email), { margin: 2, width: 220 }) };
}

export async function removeAdmin(form: FormData) {
  const actor = await requireOwner();
  const user = await target(actor, id(form));
  await run("UPDATE users SET role = 'member' WHERE id = ? AND role = 'admin'", [user.id]);
  await run("DELETE FROM sessions WHERE user_id = ?", [user.id]);
  await audit(actor, "removed admin", user.email);
  back("/admin/team", "ok", "saved");
}

/* ------------------------------------------------------------------ lessons */

const ORDERED = { modules: "modules", lessons: "lessons", faq: "faq", testimonials: "testimonials" } as const;

/** Moves one row up or down among its neighbours. */
export async function move(form: FormData) {
  const actor = await requireStaff();
  const table = ORDERED[text(form, "table", 20) as keyof typeof ORDERED];
  const to = safeReturn(form);
  if (!table) back(to, "error", "check");
  const rowId = id(form);
  const group = table === "lessons" ? id(form, "group") : 0;
  const list = await rows<{ id: number }>(
    `SELECT id FROM ${table} ${group ? "WHERE module_id = ?" : ""} ORDER BY position, id`,
    group ? [group] : [],
  );
  const at = list.findIndex((r) => r.id === rowId);
  const next = at + (form.get("dir") === "up" ? -1 : 1);
  if (at < 0 || next < 0 || next >= list.length) back(to, "ok", "saved");
  [list[at], list[next]] = [list[next], list[at]];
  await transaction(async (c) => {
    for (const [position, r] of list.entries()) await c.execute(`UPDATE ${table} SET position = ? WHERE id = ?`, [position, r.id]);
  });
  await changed(actor, `reordered ${table}`, `id ${rowId}`);
  back(to, "ok", "saved");
}

/** Only addresses inside the admin panel */
const safeReturn = (form: FormData) => {
  const to = text(form, "back", 100);
  return /^\/admin[\w/-]*$/.test(to) ? to : "/admin";
};

const nextPosition = async (table: "modules" | "faq" | "testimonials") =>
  Number((await one<{ n: number }>(`SELECT COALESCE(MAX(position), -1) + 1 AS n FROM ${table}`))?.n ?? 0);

export async function saveModule(form: FormData) {
  const actor = await requireStaff();
  const moduleId = id(form);
  const title = text(form, "title", 120);
  if (!title) back("/admin/courses", "error", "check");
  const values = [title, text(form, "body", 600), form.get("prime") === "on", form.get("published") === "on"];
  if (moduleId) await run("UPDATE modules SET title = ?, body = ?, prime = ?, published = ? WHERE id = ?", [...values, moduleId]);
  else await run("INSERT INTO modules (title, body, prime, published, position) VALUES (?, ?, ?, ?, ?)", [...values, await nextPosition("modules")]);
  await changed(actor, moduleId ? "edited module" : "added module", title);
  back("/admin/courses", "ok", "saved");
}

const videoOk = (url: string) =>
  url === "" || /^https:\/\/((www\.|m\.)?youtube\.com|youtu\.be|(player\.)?vimeo\.com)\/\S+$/.test(url) || /^https:\/\/\S+\.mp4(\?\S*)?$/.test(url);

export async function saveLesson(form: FormData) {
  const actor = await requireStaff();
  const lessonId = id(form);
  const moduleId = id(form, "module");
  const title = text(form, "title", 120);
  const video = text(form, "video", 500);
  if (!title || !moduleId) back("/admin/courses", "error", "check");
  if (!videoOk(video)) back("/admin/courses", "error", "video");
  if (lessonId) await run("UPDATE lessons SET title = ?, video_url = ? WHERE id = ?", [title, video, lessonId]);
  else {
    const last = await one<{ n: number }>("SELECT COALESCE(MAX(position), -1) + 1 AS n FROM lessons WHERE module_id = ?", [moduleId]);
    await run("INSERT INTO lessons (module_id, title, video_url, position) VALUES (?, ?, ?, ?)", [moduleId, title, video, Number(last?.n ?? 0)]);
  }
  await changed(actor, lessonId ? "edited lesson" : "added lesson", title);
  back("/admin/courses", "ok", "saved");
}

/* ------------------------------------------------------------------ deleting content */

export async function remove(form: FormData) {
  const actor = await requireStaff();
  const tables = { modules: "modules", lessons: "lessons", faq: "faq", headlines: "headlines", testimonials: "testimonials" } as const;
  const table = tables[text(form, "table", 20) as keyof typeof tables];
  const to = safeReturn(form);
  if (!table) back(to, "error", "check");
  const rowId = id(form);
  if (table === "testimonials") {
    const row = await one<{ src: string }>("SELECT src FROM testimonials WHERE id = ?", [rowId]);
    // Only uploaded files are removed from the disk. The ones that came with the site stay.
    if (row?.src.startsWith("/uploads/")) await run("DELETE FROM uploads WHERE name = ?", [row.src.slice("/uploads/".length)]);
  }
  await run(`DELETE FROM ${table} WHERE id = ?`, [rowId]);
  // The database forgot the videos with the lessons; this removes their files
  if (table === "lessons" || table === "modules") await sweepVideos();
  await changed(actor, `deleted from ${table}`, `id ${rowId}`);
  back(to, "ok", "deleted");
}

/* ------------------------------------------------------------------ testimonials, FAQ, headlines */

/** The file type is read from the first bytes, not from the name the browser sent. */
function imageType(b: Buffer) {
  if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "jpg";
  if (b.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) return "png";
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

export async function addTestimonial(form: FormData) {
  const actor = await requireStaff();
  const to = "/admin/content/testimonials";
  const file = form.get("image");
  if (!(file instanceof File) || !file.size || file.size > 4 * 1024 * 1024) back(to, "error", "image");
  const bytes = Buffer.from(await file.arrayBuffer());
  const type = imageType(bytes);
  if (!type) back(to, "error", "image");
  const name = `${randomBytes(12).toString("hex")}.${type}`;
  await run("INSERT INTO uploads (name, type, bytes) VALUES (?, ?, ?)", [name, type === "jpg" ? "image/jpeg" : `image/${type}`, bytes]);
  await run("INSERT INTO testimonials (src, position) VALUES (?, ?)", [`/uploads/${name}`, await nextPosition("testimonials")]);
  await changed(actor, "added testimonial", name);
  back(to, "ok", "saved");
}

export async function showTestimonial(form: FormData) {
  const actor = await requireStaff();
  await run("UPDATE testimonials SET visible = ? WHERE id = ?", [form.get("visible") === "1", id(form)]);
  await changed(actor, "changed testimonial", `id ${id(form)}`);
  back("/admin/content/testimonials", "ok", "saved");
}

export async function saveFaq(form: FormData) {
  const actor = await requireStaff();
  const to = "/admin/content/faq";
  const faqId = id(form);
  const question = text(form, "question");
  const answer = text(form, "answer", 2000);
  const href = text(form, "link_href", 300);
  if (!question || !answer || !webLink(href)) back(to, "error", "check");
  const values = [question, answer, text(form, "words", 500), text(form, "link_name", 80), href];
  if (faqId) await run("UPDATE faq SET question = ?, answer = ?, words = ?, link_name = ?, link_href = ? WHERE id = ?", [...values, faqId]);
  else await run("INSERT INTO faq (question, answer, words, link_name, link_href, position) VALUES (?, ?, ?, ?, ?, ?)", [...values, await nextPosition("faq")]);
  await changed(actor, faqId ? "edited answer" : "added answer", question);
  back(to, "ok", "saved");
}

export async function saveHeadline(form: FormData) {
  const actor = await requireStaff();
  const to = "/admin/content/headlines";
  const headlineId = id(form);
  const date = day(text(form, "day", 10));
  const title = text(form, "title");
  const href = text(form, "href", 500);
  const about = ["XAU", "USD", "EUR", "GBP"].includes(text(form, "about", 3)) ? text(form, "about", 3) : "USD";
  if (!date || !title || !/^https:\/\/\S+$/.test(href)) back(to, "error", "check");
  const values = [date, title, text(form, "summary", 600), text(form, "source", 80), href, about];
  if (headlineId) await run("UPDATE headlines SET day = ?, title = ?, summary = ?, source = ?, href = ?, about = ? WHERE id = ?", [...values, headlineId]);
  else await run("INSERT INTO headlines (day, title, summary, source, href, about) VALUES (?, ?, ?, ?, ?, ?)", values);
  await changed(actor, headlineId ? "edited headline" : "added headline", title);
  back(to, "ok", "saved");
}

/* ------------------------------------------------------------------ Fed dates and policy pages */

async function writeSetting(name: string, value: unknown) {
  await run("INSERT INTO settings (name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)", [name, JSON.stringify(value)]);
}

export async function saveFed(form: FormData) {
  const actor = await requireStaff();
  const to = "/admin/content/fed";
  const from = Number(text(form, "from", 6));
  const upper = Number(text(form, "to", 6));
  const statement = text(form, "statement", 300);
  const lines = text(form, "meetings", 2000).split("\n").map((l) => l.trim()).filter(Boolean);
  const meetings = lines.map((line) => {
    // 2027-01-26 to 2027-01-27
    const [first, last] = line.split(/\s+to\s+/).map(day);
    if (!first || !last || first > last) return null;
    const a = new Date(first);
    const b = new Date(last);
    return {
      y: b.getUTCFullYear(),
      m: b.getUTCMonth() + 1,
      from: a.getUTCDate(),
      to: b.getUTCDate(),
      ...(a.getUTCMonth() !== b.getUTCMonth() && { fromMonth: a.getUTCMonth() + 1 }),
    };
  });
  const on = form.get("on") === "on";
  const badRange = !Number.isFinite(from) || !Number.isFinite(upper) || from < 0 || upper < from || upper > 30;
  if (badRange || !meetings.length || meetings.includes(null) || !/^https:\/\/\S+$/.test(statement)) back(to, "error", "check");
  await writeSetting("fed", {
    on,
    rate: { from, to: upper },
    last: { date: text(form, "lastDate", 40), text: text(form, "lastText", 300) },
    statement,
    meetings,
  });
  await changed(actor, on ? "set Fed dates by hand" : "saved Fed dates (automatic)", "Fed");
  back(to, "ok", "saved");
}

export async function savePolicy(form: FormData) {
  const actor = await requireStaff();
  const doc = legalDocs.find((d) => d.slug === text(form, "slug", 40));
  if (!doc) back("/admin/content/policies", "error", "missing");
  const to = `/admin/content/policies?page=${doc.slug}`;
  if (form.get("what") === "original") {
    await run("DELETE FROM settings WHERE name = ?", [`legal:${doc.slug}`]);
  } else {
    const body = text(form, "text", 60_000);
    const effective = text(form, "effective", 40);
    if (!body || !effective) back(to, "error", "check");
    await writeSetting(`legal:${doc.slug}`, { text: body, effective });
  }
  await changed(actor, "edited policy", doc.title);
  back(to, "ok", "saved");
}

/* ------------------------------------------------------------------ settings: Owner only */

export async function saveSettings(form: FormData) {
  const actor = await requireOwner();
  const free = whole(form, "free", 1000);
  const prime = whole(form, "prime", 1000);
  const currency = text(form, "currency", 3).toUpperCase();
  if (free === null || prime === null || !/^[A-Z]{3}$/.test(currency)) back("/admin/settings", "error", "check");
  const mentorshipPrice = text(form, "mentorship", 40) || null;
  await writeSetting("general", { primePrice: text(form, "price", 40) || null, mentorshipPrice, checks: { free, prime }, currency });
  await changed(actor, "changed settings", `free ${free}, Prime ${prime}`);
  back("/admin/settings", "ok", "saved");
}

/* ------------------------------------------------------------------ support */

export async function answerTicket(form: FormData) {
  const actor = await requireStaff();
  const ticketId = id(form);
  const to = `/admin/support/${ticketId}`;
  if (!(await one("SELECT id FROM tickets WHERE id = ?", [ticketId]))) back("/admin/support", "error", "missing");
  const body = text(form, "body", 2000);
  const close = form.get("what") === "close";
  if (!body && !close) back(to, "error", "check");
  if (body) await run("INSERT INTO ticket_messages (ticket_id, from_staff, body) VALUES (?, 1, ?)", [ticketId, body]);
  await run("UPDATE tickets SET status = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?", [close ? "closed" : "answered", ticketId]);
  await audit(actor, close ? "closed message" : "replied to message", `message ${ticketId}`);
  back(to, "ok", "saved");
}
