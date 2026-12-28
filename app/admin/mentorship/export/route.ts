import type { NextRequest } from "next/server";
import { requireOwner } from "@/lib/server/auth";
import { one } from "@/lib/server/db";
import { enrolled } from "@/lib/server/enrolled";
import type { Batch } from "@/lib/server/mentorship";

/** One cell. A leading tab keeps a spreadsheet from reading typed text as a formula, and keeps + numbers whole. */
const cell = (value: unknown) => {
  const text = String(value ?? "");
  return `"${(/^[=+\-@\t\r]/.test(text) ? `\t${text}` : text).replace(/"/g, '""')}"`;
};

export async function GET(request: NextRequest) {
  await requireOwner();
  const batch = await one<Batch>("SELECT id, name, opens FROM batches WHERE id = ?", [Number(request.nextUrl.searchParams.get("batch")) || 0]);
  if (!batch) return new Response("Not found", { status: 404 });
  const lines = [
    ["Batch", "Name", "Email", "WhatsApp", "Amount", "Currency", "Payment", "Added on"],
    ...(await enrolled(batch.id)).map((p) => [batch.name, p.name, p.email, p.phone, p.amount, p.currency, p.status, p.created_at.toISOString().slice(0, 10)]),
  ];
  // The mark at the start tells Excel the file is UTF-8
  return new Response("\uFEFF" + lines.map((l) => l.map(cell).join(",")).join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="batch-${batch.id}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
