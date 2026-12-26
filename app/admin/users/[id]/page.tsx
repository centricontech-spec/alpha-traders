import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResetLink } from "@/components/admin/reset-link";
import { Confirm, Head, Input, Table, date, money, type Search } from "@/components/admin/ui";
import { isPrime, requireStaff } from "@/lib/server/auth";
import { one, rows } from "@/lib/server/db";
import { changePrime, givePrime, resetTwoStep, setBlocked } from "../../actions";

export const metadata: Metadata = { title: "Account" };

type User = {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: "member" | "admin" | "owner";
  blocked: number;
  prime_until: string | null;
  prime_cancelled: number;
  totp_on: number;
  created_at: Date;
  last_login_at: Date | null;
};

export default async function Account({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  const staff = await requireStaff();
  const owner = staff.role === "owner";
  const userId = Number((await params).id) || 0;
  const user = await one<User>(
    `SELECT id, name, email, phone, role, blocked, prime_until, prime_cancelled, totp_on, created_at, last_login_at
       FROM users WHERE id = ?`,
    [userId],
  );
  if (!user) notFound();
  const payments = owner
    ? await rows<{ id: number; amount: number; currency: string; method: string; reference: string; status: string; days: number; created_at: Date }>(
        "SELECT id, amount, currency, method, reference, status, days, created_at FROM payments WHERE user_id = ? ORDER BY id DESC LIMIT 50",
        [userId],
      )
    : [];
  const mayChange = user.role === "member" || (user.role === "admin" && owner);
  const prime = isPrime(user.prime_until);

  return (
    <>
      <Head title={user.name} lead={user.email} search={await searchParams} />
      <p className="mt-3 text-[color:var(--soft)]">
        {user.role === "member" ? "Member" : user.role === "admin" ? "Admin" : "Owner"} · {user.phone || "no number"} · joined {date(user.created_at)} · last
        sign in {date(user.last_login_at)}
        {user.blocked ? " · blocked" : ""}
      </p>

      <div className="mt-6 grid items-start gap-4 lg:grid-cols-2">
        <section className="ef-well">
          <h2 className="ef-h2">Prime</h2>
          <p className="mt-1">
            {prime ? `Open until ${date(user.prime_until)}${user.prime_cancelled ? ", will not renew" : ""}.` : user.prime_until ? `Ended ${date(user.prime_until)}.` : "Never had Prime."}
          </p>
          {owner ? (
            <>
              <form action={givePrime} className="ad-form mt-4">
                <input type="hidden" name="id" value={user.id} />
                <Input label="Days to add" name="days" type="number" min={1} max={3660} defaultValue={30} required />
                <Input label="Amount received (0 for a free grant)" name="amount" type="number" min={0} step="0.01" defaultValue={0} />
                <Input label="Paid by" name="method" maxLength={40} placeholder="Easypaisa, bank, card" />
                <Input label="Transaction reference" name="reference" maxLength={100} />
                <div className="ad-row">
                  <button type="submit" name="status" value="paid" className="ef-btn ef-btn--gold">
                    Give Prime
                  </button>
                  <button type="submit" name="status" value="failed" className="ef-btn ef-btn--quiet">
                    Record as failed payment
                  </button>
                </div>
              </form>
              {prime && (
                <div className="ad-row mt-4">
                  <form action={changePrime}>
                    <input type="hidden" name="id" value={user.id} />
                    <button className="ef-btn" name="what" value={user.prime_cancelled ? "resume" : "cancel"}>
                      {user.prime_cancelled ? "Undo cancellation" : "Mark as cancelled"}
                    </button>
                  </form>
                  <Confirm label="Remove Prime now">
                    <form action={changePrime}>
                      <input type="hidden" name="id" value={user.id} />
                      <button className="ef-btn" name="what" value="remove">
                        Yes, remove it
                      </button>
                    </form>
                  </Confirm>
                </div>
              )}
            </>
          ) : (
            <p className="ef-small ef-dim mt-3">Only the Owner changes Prime and payments.</p>
          )}
        </section>

        <section className="ef-well grid justify-items-start gap-4">
          <h2 className="ef-h2">Access</h2>
          {mayChange ? (
            <>
              <ResetLink userId={user.id} />
              <form action={setBlocked}>
                <input type="hidden" name="id" value={user.id} />
                <input type="hidden" name="blocked" value={user.blocked ? "0" : "1"} />
                <button className="ef-btn">{user.blocked ? "Unblock this account" : "Block this account"}</button>
              </form>
              {owner && Boolean(user.totp_on) && (
                <form action={resetTwoStep}>
                  <input type="hidden" name="id" value={user.id} />
                  <button className="ef-btn">Reset two-step login</button>
                </form>
              )}
            </>
          ) : (
            <p className="ef-dim">Staff accounts are changed by the Owner. The Owner account is changed with npm run db:owner.</p>
          )}
        </section>
      </div>

      {owner && (
        <>
          <h2 className="ef-h2 mt-8">Payments</h2>
          <Table columns={["Date", "Amount", "Method", "Reference", "Days", "Status"]} empty={!payments.length && "No payments recorded."}>
            {payments.map((p) => (
              <tr key={p.id}>
                <td>{date(p.created_at)}</td>
                <td>{money(p.amount, p.currency)}</td>
                <td>{p.method}</td>
                <td>{p.reference}</td>
                <td>{p.days}</td>
                <td>{p.status}</td>
              </tr>
            ))}
          </Table>
        </>
      )}
    </>
  );
}
