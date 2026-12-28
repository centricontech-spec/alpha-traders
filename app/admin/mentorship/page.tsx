import type { Metadata } from "next";
import Link from "next/link";
import { Confirm, Head, Input, Table, date, money, type Search } from "@/components/admin/ui";
import { requireOwner } from "@/lib/server/auth";
import { getSettings } from "@/lib/server/content";
import { rows } from "@/lib/server/db";
import { enrolled } from "@/lib/server/enrolled";
import type { Batch } from "@/lib/server/mentorship";
import { addStudent, removeBatch, removeStudent, saveBatch } from "./actions";

export const metadata: Metadata = { title: "Mentorship" };

export default async function Mentorship({ searchParams }: { searchParams: Promise<Search> }) {
  await requireOwner();
  const search = await searchParams;
  const [batches, people, settings] = await Promise.all([
    rows<Batch>("SELECT id, name, opens FROM batches ORDER BY opens DESC, id DESC"),
    enrolled(),
    getSettings(),
  ]);
  const open = Number(search.batch) || batches[0]?.id;
  const price = settings.mentorshipPrice?.match(/\d+(\.\d+)?/)?.[0] ?? "";

  return (
    <>
      <Head title="Mentorship" lead="Batches, and who has paid for each one. Members see the next date on their Mentorship tab." search={search} />

      <section className="ef-well mt-4">
        <h2 className="ef-h2 mb-3">New batch</h2>
        <form action={saveBatch} className="ad-row">
          <input className="ef-input !w-56" name="name" placeholder={`Batch ${batches.length + 1}`} aria-label="Batch name" maxLength={80} required />
          <input className="ef-input !w-48" name="opens" type="date" aria-label="Enrollment opens" required />
          <button className="ef-btn ef-btn--gold">Add batch</button>
        </form>
        <p className="ef-small ef-dim mt-2">The date is the day enrollment opens. The price is set under Settings.</p>
      </section>

      {batches.map((b) => {
        const list = people.filter((p) => p.batch_id === b.id);
        return (
          <details key={b.id} className="ef-well mt-3" open={b.id === open}>
            <summary className="flex cursor-pointer flex-wrap justify-between gap-2">
              <span className="font-medium">{b.name}</span>
              <span className="ef-small ef-dim">
                {date(b.opens)} · {list.length} {list.length === 1 ? "member" : "members"}
              </span>
            </summary>
            <div className="mt-4 grid gap-4">
              <div className="ad-row">
                <form action={saveBatch} className="ad-row">
                  <input type="hidden" name="id" value={b.id} />
                  <input className="ef-input !w-56" name="name" defaultValue={b.name} aria-label="Batch name" maxLength={80} required />
                  <input className="ef-input !w-48" name="opens" type="date" defaultValue={b.opens} aria-label="Enrollment opens" required />
                  <button className="ef-btn">Save</button>
                </form>
                <Link href={`/admin/mentorship/export?batch=${b.id}`} prefetch={false} className="ef-btn">
                  Export to sheet
                </Link>
                <Confirm label="Delete batch">
                  <form action={removeBatch}>
                    <input type="hidden" name="id" value={b.id} />
                    <button className="ef-btn">Yes, delete it and its list</button>
                  </form>
                </Confirm>
              </div>

              <Table columns={["Member", "WhatsApp", "Paid", "Added", ""]} empty={!list.length && "Nobody in this batch yet."}>
                {list.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link className="ef-link" href={`/admin/users/${p.user_id}`}>
                        {p.name}
                      </Link>
                      <span className="ef-dim ef-small block">{p.email}</span>
                    </td>
                    <td>{p.phone || "—"}</td>
                    <td>{p.amount === null ? "—" : `${money(p.amount, p.currency!)}${p.status === "paid" ? "" : ` (${p.status})`}`}</td>
                    <td>{date(p.created_at)}</td>
                    <td>
                      <Confirm label="Remove">
                        <form action={removeStudent}>
                          <input type="hidden" name="id" value={p.id} />
                          <input type="hidden" name="batch" value={b.id} />
                          <button className="ef-btn">Yes, remove from batch</button>
                        </form>
                      </Confirm>
                    </td>
                  </tr>
                ))}
              </Table>

              <div>
                <h3 className="ef-h2 mb-2">Add someone who paid</h3>
                <form action={addStudent} className="ad-form">
                  <input type="hidden" name="batch" value={b.id} />
                  <Input label="Their account email" name="email" type="email" maxLength={120} required />
                  <Input label="WhatsApp number" name="phone" type="tel" maxLength={30} />
                  <Input label={`Amount paid (${settings.currency})`} name="amount" type="number" min={0} step="0.01" defaultValue={price} required />
                  <Input label="How they paid" name="method" maxLength={40} placeholder="Bank, Binance…" />
                  <Input label="Reference" name="reference" maxLength={100} />
                  <button className="ef-btn ef-btn--gold">Add and give 2 months of Prime</button>
                </form>
              </div>
            </div>
          </details>
        );
      })}
    </>
  );
}
