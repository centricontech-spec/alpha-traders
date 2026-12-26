import type { Metadata } from "next";
import Link from "next/link";
import { TwoStepCode } from "@/components/admin/two-step-code";
import { Confirm, Head, Input, Table, date, type Search } from "@/components/admin/ui";
import { requireOwner } from "@/lib/server/auth";
import { rows } from "@/lib/server/db";
import { addAdmin, removeAdmin } from "../actions";

export const metadata: Metadata = { title: "Admins" };

export default async function Team({ searchParams }: { searchParams: Promise<Search> }) {
  await requireOwner();
  const staff = await rows<{ id: number; name: string; email: string; role: string; totp_on: number; last_login_at: Date | null }>(
    "SELECT id, name, email, role, totp_on, last_login_at FROM users WHERE role <> 'member' ORDER BY role DESC, name",
  );
  return (
    <>
      <Head title="Admins" lead="Admins manage lessons, content, members and support. Payments, settings and this page stay with you." search={await searchParams} />
      <Table columns={["Name", "Role", "Two-step", "Last sign in", ""]}>
        {staff.map((s) => (
          <tr key={s.id}>
            <td>
              <Link className="ef-link" href={`/admin/users/${s.id}`}>
                {s.name}
              </Link>
              <span className="ef-dim ef-small block">{s.email}</span>
            </td>
            <td>{s.role === "owner" ? "Owner" : "Admin"}</td>
            <td>
              <span className="block">{s.totp_on ? "On" : "Not set up"}</span>
              {s.role === "admin" && <TwoStepCode userId={s.id} has={Boolean(s.totp_on)} />}
            </td>
            <td>{date(s.last_login_at)}</td>
            <td>
              {s.role === "admin" && (
                <Confirm label="Remove">
                  <form action={removeAdmin}>
                    <input type="hidden" name="id" value={s.id} />
                    <button className="ef-btn">Yes, remove</button>
                  </form>
                </Confirm>
              )}
            </td>
          </tr>
        ))}
      </Table>
      <form action={addAdmin} className="ef-well ad-form mt-4">
        <Input label="Email of the new admin" name="email" type="email" maxLength={120} required hint="They sign up as a member first." />
        <button className="ef-btn ef-btn--gold">Make admin</button>
      </form>
    </>
  );
}
