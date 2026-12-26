import Link from "next/link";
import { Head, Table, date, money, type Search } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/auth";
import { one, rows } from "@/lib/server/db";

export default async function Overview({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await requireStaff();
  const owner = user.role === "owner";
  const [members, income, renewals, open] = await Promise.all([
    one<{ total: number; prime: number; fresh: number }>(
      `SELECT COUNT(*) AS total,
              COALESCE(SUM(prime_until >= UTC_DATE()), 0) AS prime,
              COALESCE(SUM(created_at >= UTC_TIMESTAMP() - INTERVAL 7 DAY), 0) AS fresh
         FROM users WHERE role = 'member'`,
    ),
    owner
      ? rows<{ currency: string; total: number }>(
          "SELECT currency, SUM(amount) AS total FROM payments WHERE status = 'paid' AND created_at >= DATE_FORMAT(UTC_DATE(), '%Y-%m-01') GROUP BY currency",
        )
      : [],
    rows<{ id: number; name: string; email: string; prime_until: string; prime_cancelled: number }>(
      `SELECT id, name, email, prime_until, prime_cancelled FROM users
        WHERE prime_until BETWEEN UTC_DATE() AND UTC_DATE() + INTERVAL 7 DAY ORDER BY prime_until LIMIT 20`,
    ),
    one<{ n: number }>("SELECT COUNT(*) AS n FROM tickets WHERE status = 'open'"),
  ]);

  const stats: [string, string, string?][] = [
    ["Members", String(members?.total ?? 0), "/admin/users"],
    ["Active Prime", String(members?.prime ?? 0), "/admin/users?show=prime"],
    ["New in 7 days", String(members?.fresh ?? 0), "/admin/users"],
    ["Messages waiting", String(open?.n ?? 0), "/admin/support"],
  ];
  if (owner) {
    stats.push(["Income this month", income.length ? income.map((i) => money(i.total, i.currency)).join(" + ") : "0", "/admin/payments"]);
  }

  return (
    <>
      <Head title="Overview" search={await searchParams} />
      <div className="ad-stats">
        {stats.map(([name, value, href]) => (
          <Link key={name} href={href!} className="ef-well">
            <p className="ef-dim">{name}</p>
            <p className="ef-figure mt-2 text-[1.75rem]">{value}</p>
          </Link>
        ))}
      </div>
      <h2 className="ef-h2 mt-8">Renewals due in the next 7 days</h2>
      <Table columns={["Member", "Ends", ""]} empty={!renewals.length && "Nobody's Prime ends in the next 7 days."}>
        {renewals.map((r) => (
          <tr key={r.id}>
            <td>
              <Link className="ef-link" href={`/admin/users/${r.id}`}>
                {r.name}
              </Link>
              <span className="ef-dim ef-small block">{r.email}</span>
            </td>
            <td>{date(r.prime_until)}</td>
            <td className="ef-dim">{r.prime_cancelled ? "Will not renew" : ""}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
