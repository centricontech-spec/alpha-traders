import type { Metadata } from "next";
import Link from "next/link";
import { Head, Pager, Table, date, pageNumber, type Search } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/auth";
import { rows } from "@/lib/server/db";

export const metadata: Metadata = { title: "Support" };

export default async function Support({ searchParams }: { searchParams: Promise<Search> }) {
  await requireStaff();
  const search = await searchParams;
  const page = pageNumber(search);
  const list = await rows<{ id: number; subject: string; status: string; updated_at: Date; name: string }>(
    `SELECT t.id, t.subject, t.status, t.updated_at, u.name FROM tickets t JOIN users u ON u.id = t.user_id
      ORDER BY t.status = 'open' DESC, t.updated_at DESC LIMIT 51 OFFSET ${(page - 1) * 50}`,
  );
  return (
    <>
      <Head title="Support" lead="Messages from members. The waiting ones are first." search={search} />
      <Table columns={["Message", "From", "Updated", "Status"]} empty={!list.length && "No messages yet."}>
        {list.slice(0, 50).map((t) => (
          <tr key={t.id}>
            <td>
              <Link className="ef-link" href={`/admin/support/${t.id}`}>
                {t.subject}
              </Link>
            </td>
            <td>{t.name}</td>
            <td>{date(t.updated_at)}</td>
            <td>{t.status === "open" ? "Waiting" : t.status}</td>
          </tr>
        ))}
      </Table>
      <Pager page={page} more={list.length > 50} href={(n) => `/admin/support?page=${n}`} />
    </>
  );
}
