"use server";

import { redirect } from "next/navigation";
import { audit, requireOwner } from "@/lib/server/auth";
import { getSettings } from "@/lib/server/content";
import { one, run, transaction } from "@/lib/server/db";

const text = (form: FormData, name: string, max: number) => String(form.get(name) ?? "").trim().slice(0, max);
const id = (form: FormData, name = "id") => {
  const n = Number(form.get(name));
  return Number.isInteger(n) && n > 0 ? n : 0;
};
const back = (key: "ok" | "error", code: string, batch = 0): never =>
  redirect(`/admin/mentorship?${key}=${code}${batch ? `&batch=${batch}` : ""}`);

export async function saveBatch(form: FormData) {
  const actor = await requireOwner();
  const batchId = id(form);
  const name = text(form, "name", 80);
  const opens = text(form, "opens", 10);
  if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(opens) || Number.isNaN(Date.parse(opens))) back("error", "check", batchId);
  if (batchId) await run("UPDATE batches SET name = ?, opens = ? WHERE id = ?", [name, opens, batchId]);
  else await run("INSERT INTO batches (name, opens) VALUES (?, ?)", [name, opens]);
  await audit(actor, batchId ? "edited batch" : "added batch", name);
  back("ok", "saved", batchId);
}

export async function removeBatch(form: FormData) {
  const actor = await requireOwner();
  // The payments stay in the income. Only the batch and its list go.
  await run("DELETE FROM batches WHERE id = ?", [id(form)]);
  await audit(actor, "deleted batch", `batch ${id(form)}`);
  back("ok", "deleted");
}

/** Someone paid: records the payment, gives 2 months of Prime and puts them in the batch. */
export async function addStudent(form: FormData) {
  const actor = await requireOwner();
  const batchId = id(form, "batch");
  const email = text(form, "email", 120).toLowerCase();
  const phone = text(form, "phone", 30);
  const amount = Number(text(form, "amount", 12) || "0");
  if (!batchId || !Number.isFinite(amount) || amount < 0 || amount > 9_999_999) back("error", "check", batchId);
  const user = await one<{ id: number; phone: string }>("SELECT id, phone FROM users WHERE email = ?", [email]);
  if (!user) return back("error", "noaccount", batchId);
  if (!(await one("SELECT id FROM batches WHERE id = ?", [batchId]))) back("error", "missing");
  if (await one("SELECT id FROM enrollments WHERE batch_id = ? AND user_id = ?", [batchId, user.id])) back("error", "twice", batchId);
  const { currency } = await getSettings();
  await transaction(async (c) => {
    let payment: number | null = null;
    if (amount > 0) {
      const [made] = await c.execute(
        "INSERT INTO payments (user_id, amount, currency, method, reference, status, days, recorded_by) VALUES (?, ?, ?, ?, ?, 'paid', 61, ?)",
        [user.id, amount, currency, text(form, "method", 40), text(form, "reference", 100) || "Mentorship", actor.id],
      );
      payment = (made as { insertId: number }).insertId;
    }
    await c.execute(
      `UPDATE users SET prime_until = DATE_ADD(GREATEST(COALESCE(prime_until, UTC_DATE()), UTC_DATE()), INTERVAL 2 MONTH),
         prime_cancelled = 0, phone = IF(phone = '', ?, phone) WHERE id = ?`,
      [phone, user.id],
    );
    await c.execute("INSERT INTO enrollments (batch_id, user_id, phone, payment_id) VALUES (?, ?, ?, ?)", [
      batchId,
      user.id,
      phone || user.phone,
      payment,
    ]);
  });
  await audit(actor, "added to mentorship", email);
  back("ok", "saved", batchId);
}

export async function removeStudent(form: FormData) {
  const actor = await requireOwner();
  const batchId = id(form, "batch");
  await run("DELETE FROM enrollments WHERE id = ?", [id(form)]);
  await audit(actor, "removed from mentorship", `batch ${batchId}`);
  back("ok", "deleted", batchId);
}
