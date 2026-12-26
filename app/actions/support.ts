"use server";

import { currentUser } from "@/lib/server/auth";
import { one, rows, run, transaction } from "@/lib/server/db";
import { allowed, note } from "@/lib/server/limit";

export type Ticket = {
  id: number;
  subject: string;
  status: "open" | "answered" | "closed";
  messages: { id: number; staff: boolean; body: string }[];
};

/** The signed-in member's own messages to the team, newest first. */
export async function myTickets(): Promise<Ticket[]> {
  const user = await currentUser();
  if (!user) return [];
  const tickets = await rows<{ id: number; subject: string; status: Ticket["status"] }>(
    "SELECT id, subject, status FROM tickets WHERE user_id = ? ORDER BY updated_at DESC LIMIT 20",
    [user.id],
  );
  const messages = await rows<{ id: number; ticket_id: number; from_staff: number; body: string }>(
    `SELECT m.id, m.ticket_id, m.from_staff, m.body FROM ticket_messages m
       JOIN tickets t ON t.id = m.ticket_id WHERE t.user_id = ? ORDER BY m.id`,
    [user.id],
  );
  return tickets.map((t) => ({
    ...t,
    messages: messages.filter((m) => m.ticket_id === t.id).map((m) => ({ id: m.id, staff: Boolean(m.from_staff), body: m.body })),
  }));
}

/** A new message, or a reply when `ticket` is given. */
export async function writeToTeam(input: { ticket?: number; body: string }): Promise<{ error?: string; tickets?: Ticket[] }> {
  const user = await currentUser();
  if (!user) return { error: "Sign in again to send this." };
  const body = String(input.body ?? "").trim().slice(0, 2000);
  if (!body) return { error: "Write your message first." };
  const bucket = `support:${user.id}`;
  if (!(await allowed(bucket, 8))) return { error: "That is a lot of messages. Wait a few minutes." };
  await note(bucket);
  if (input.ticket) {
    const own = await one("SELECT id FROM tickets WHERE id = ? AND user_id = ?", [Number(input.ticket), user.id]);
    if (!own) return { error: "That conversation was not found." };
    await run("INSERT INTO ticket_messages (ticket_id, body) VALUES (?, ?)", [Number(input.ticket), body]);
    await run("UPDATE tickets SET status = 'open', updated_at = UTC_TIMESTAMP() WHERE id = ?", [Number(input.ticket)]);
  } else {
    await transaction(async (c) => {
      const [made] = await c.execute("INSERT INTO tickets (user_id, subject) VALUES (?, ?)", [user.id, body.split("\n")[0].slice(0, 150)]);
      await c.execute("INSERT INTO ticket_messages (ticket_id, body) VALUES (?, ?)", [(made as { insertId: number }).insertId, body]);
    });
  }
  return { tickets: await myTickets() };
}
