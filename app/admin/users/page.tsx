import type { Metadata } from "next";
import Link from "next/link";
import { Head, Pager, Table, date, pageNumber, type Search } from "@/components/admin/ui";
import { isPrime, requireStaff } from "@/lib/server/auth";
import { rows } from "@/lib/server/db";

export const metadata: Metadata = { title: "Users" };

const filters = {
  all: ["Everyone", "1"],
  prime: ["Active Prime", "prime_until >= UTC_DATE()"],
  ending: ["Ending in 7 days", "prime_until BETWEEN UTC_DATE() AND UTC_DATE() + INTERVAL 7 DAY"],
  expired: ["Expired", "prime_until < UTC_DATE()"],
  cancelled: ["Will not renew", "prime_cancelled = 1"],
  free: ["Free", "(prime_until IS NULL OR prime_until < UTC_DATE())"],
  blocked: ["Blocked", "blocked = 1"],
} as const;

type Row = { id: number; name: string; email: string; role: string; blocked: number; prime_until: string | null; created_at: Date };

export default async function Users({ searchParams }: { searchParams: Promise<Search> }) {
  await requireStaff();
  const search = await searchParams;
  const q = String(search.q ?? "").trim().slice(0, 80);
  const show = (String(search.show) in filters ? String(search.show) : "all") as keyof typeof filters;
  const page = pageNumber(search);
  const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  // The filter text comes from the fixed list above, the search from a parameter
  const list = await rows<Row>(
    `SELECT id, name, email, role, blocked, prime_until, created_at FROM users
      WHERE ${filters[show][1]} AND (name LIKE ? OR email LIKE ? OR phone LIKE ?)
      ORDER BY created_at DESC, id DESC LIMIT 51 OFFSET ${(page - 1) * 50}`,
    [like, like, like],
  );
  const href = (n: number) => `/admin/users?${new URLSearchParams({ q, show, page: String(n) })}`;

  return (
    <>
      <Head title="Users" lead="Members, subscribers and staff." search={search} />
      <form className="ad-row mt-4" action="/admin/users">
        <input className="ef-input !w-64" name="q" defaultValue={q} placeholder="Name, email or number" aria-label="Search" />
        <select className="ef-input !w-52" name="show" defaultValue={show} aria-label="Show">
          {Object.entries(filters).map(([key, [name]]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
        <button type="submit" className="ef-btn">
          Search
        </button>
      </form>
      <Table columns={["Name", "Plan", "Joined", "Status"]} empty={!list.length && "No accounts match."}>
        {list.slice(0, 50).map((u) => (
          <tr key={u.id}>
            <td>
              <Link className="ef-link" href={`/admin/users/${u.id}`}>
                {u.name}
              </Link>
              <span className="ef-dim ef-small block">{u.email}</span>
            </td>
            <td>
              {isPrime(u.prime_until) ? `Prime until ${date(u.prime_until)}` : u.prime_until ? `Ended ${date(u.prime_until)}` : "Free"}
            </td>
            <td>{date(u.created_at)}</td>
            <td>{u.blocked ? "Blocked" : u.role === "member" ? "Active" : u.role === "owner" ? "Owner" : "Admin"}</td>
          </tr>
        ))}
      </Table>
      <Pager page={page} more={list.length > 50} href={href} />
    </>
  );
}
