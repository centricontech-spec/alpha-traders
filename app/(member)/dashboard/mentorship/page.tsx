import type { Metadata } from "next";
import { connection } from "next/server";
import { MentorshipScreen } from "@/components/dashboard/screens/mentorship";
import { requireUser } from "@/lib/server/auth";
import { getSettings } from "@/lib/server/content";
import { myBatch, nextBatch } from "@/lib/server/mentorship";

export const metadata: Metadata = { title: "Mentorship" };

export default async function Page() {
  await connection();
  const user = await requireUser();
  const [mine, next, settings] = await Promise.all([myBatch(user.id), nextBatch(), getSettings()]);
  return (
    <MentorshipScreen
      mine={mine ? { name: mine.name, opens: mine.opens } : null}
      next={next ? { name: next.name, opens: next.opens, open: next.opens <= new Date().toISOString().slice(0, 10) } : null}
      price={settings.mentorshipPrice}
      primePrice={settings.primePrice}
      email={user.email}
    />
  );
}
