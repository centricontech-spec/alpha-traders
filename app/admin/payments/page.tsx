import type { Metadata } from "next";
import Link from "next/link";
import { Confirm, Head, Pager, Table, date, money, pageNumber, type Search } from "@/components/admin/ui";
import { requireOwner } from "@/lib/server/auth";
import { rows } from "@/lib/server/db";
import { markRefunded } from "../actions";

export const metadata: Metadata = { title: "Payments" };

type Row = {
  id: number;
  user_id: number;
  name: string;
  email: string;
  amount: number;
  currency: string;
  method: string;
  reference: string;
  status: "paid" | "failed" | "refunded";
  created_at: Date;
  prime_until: string | null;
};

export default async function Payments({ searchParams }: { searchParams: Promise<Search> }) {
  await requireOwner();
  const search = await searchParams;
  const status = ["paid", "failed", "refunded"].includes(String(search.status)) ? String(search.status) : "";
  const page = pageNumber(search);
  const list = await rows<Row>(
    `SELECT p.id, p.user_id, u.name, u.email, p.amount, p.currency, p.method, p.reference, p.status, p.created_at, u.prime_until
       FROM payments p JOIN users u ON u.id = p.user_id ${status ? "WHERE p.status = ?" : ""}
      ORDER BY p.id DESC LIMIT 51 OFFSET ${(page - 1) * 50}`,
    status ? [status] : [],
  );

  return (
    <>
      <Head title="Payments" lead="Recorded by hand until a payment gateway is connected. Add one from a member's page." search={search} />
      <div className="ad-row mt-4">
        {[
          ["", "All"],
          ["paid", "Paid"],
          ["failed", "Failed"],
          ["refunded", "Refunded"],
        ].map(([value, name]) => (
          <Link key={name} href={value ? `/admin/payments?status=${value}` : "/admin/payments"} className={`ef-btn ${value === status ? "ef-btn--gold" : ""}`}>
            {name}
          </Link>
        ))}
        <Link href="/admin/users?show=ending" className="ef-link ml-2">
          Ending soon
        </Link>
        <Link href="/admin/users?show=cancelled" className="ef-link">
          Cancellations
        </Link>
      </div>
      <Table columns={["Date", "Member", "Amount", "Method", "Prime until", "Status", ""]} empty={!list.length && "No payments yet."}>
        {list.slice(0, 50).map((p) => (
          <tr key={p.id}>
            <td>{date(p.created_at)}</td>
            <td>
              <Link className="ef-link" href={`/admin/users/${p.user_id}`}>
                {p.name}
              </Link>
              <span className="ef-dim ef-small block">{p.email}</span>
            </td>
            <td>{money(p.amount, p.currency)}</td>
            <td>
              {p.method}
              <span className="ef-dim ef-small block">{p.reference}</span>
            </td>
            <td>{date(p.prime_until)}</td>
            <td>{p.status}</td>
            <td>
              {p.status === "paid" && (
                <Confirm label="Refunded">
                  <form action={markRefunded}>
                    <input type="hidden" name="id" value={p.id} />
                    <button className="ef-btn">Yes, mark it</button>
                  </form>
                </Confirm>
              )}
            </td>
          </tr>
        ))}
      </Table>
      <Pager page={page} more={list.length > 50} href={(n) => `/admin/payments?${new URLSearchParams({ status, page: String(n) })}`} />
    </>
  );
}
