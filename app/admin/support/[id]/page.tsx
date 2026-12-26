import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Area, Head, type Search } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/auth";
import { one, rows } from "@/lib/server/db";
import { answerTicket } from "../../actions";

export const metadata: Metadata = { title: "Message" };

export default async function Ticket({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  await requireStaff();
  const id = Number((await params).id) || 0;
  const ticket = await one<{ subject: string; status: string; user_id: number; name: string }>(
    "SELECT t.subject, t.status, t.user_id, u.name FROM tickets t JOIN users u ON u.id = t.user_id WHERE t.id = ?",
    [id],
  );
  if (!ticket) notFound();
  const messages = await rows<{ id: number; from_staff: number; body: string }>(
    "SELECT id, from_staff, body FROM ticket_messages WHERE ticket_id = ? ORDER BY id",
    [id],
  );
  return (
    <>
      <Head title={ticket.subject} search={await searchParams} />
      <p className="mt-2">
        From{" "}
        <Link className="ef-link" href={`/admin/users/${ticket.user_id}`}>
          {ticket.name}
        </Link>{" "}
        · {ticket.status === "open" ? "waiting" : ticket.status}
      </p>
      <ul className="ef-well ef-rows mt-4">
        {messages.map((m) => (
          <li key={m.id} className="py-3">
            <p className="ef-small ef-dim">{m.from_staff ? "Team" : ticket.name}</p>
            <p className="whitespace-pre-wrap break-words">{m.body}</p>
          </li>
        ))}
      </ul>
      <form action={answerTicket} className="ad-form mt-4" key={messages.length}>
        <input type="hidden" name="id" value={id} />
        <Area label="Reply" name="body" maxLength={2000} />
        <div className="ad-row">
          <button className="ef-btn ef-btn--gold" name="what" value="reply">
            Send reply
          </button>
          <button className="ef-btn" name="what" value="close">
            Close
          </button>
        </div>
      </form>
    </>
  );
}
