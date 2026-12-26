import type { Metadata } from "next";
import { Head, Pager, Table, pageNumber, type Search } from "@/components/admin/ui";
import { requireOwner } from "@/lib/server/auth";
import { rows } from "@/lib/server/db";

export const metadata: Metadata = { title: "Activity log" };

export default async function Log({ searchParams }: { searchParams: Promise<Search> }) {
  await requireOwner();
  const page = pageNumber(await searchParams);
  const list = await rows<{ id: number; actor: string; action: string; target: string; at: Date }>(
    `SELECT id, actor, action, target, at FROM audit_log ORDER BY id DESC LIMIT 101 OFFSET ${(page - 1) * 100}`,
  );
  return (
    <>
      <Head title="Activity log" lead="Every change made in the admin panel. Times are UTC." />
      <Table columns={["When", "Who", "What", "On"]} empty={!list.length && "Nothing yet."}>
        {list.slice(0, 100).map((l) => (
          <tr key={l.id}>
            <td className="ef-num">{l.at.toISOString().slice(0, 16).replace("T", " ")}</td>
            <td>{l.actor}</td>
            <td>{l.action}</td>
            <td>{l.target}</td>
          </tr>
        ))}
      </Table>
      <Pager page={page} more={list.length > 100} href={(n) => `/admin/log?page=${n}`} />
    </>
  );
}
