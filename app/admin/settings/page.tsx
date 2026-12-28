import type { Metadata } from "next";
import { Head, Input, type Search } from "@/components/admin/ui";
import { requireOwner } from "@/lib/server/auth";
import { getSettings } from "@/lib/server/content";
import { saveSettings } from "../actions";

export const metadata: Metadata = { title: "Settings" };

export default async function Settings({ searchParams }: { searchParams: Promise<Search> }) {
  await requireOwner();
  const s = await getSettings();
  return (
    <>
      <Head title="Settings" search={await searchParams} />
      <form action={saveSettings} className="ef-well ad-form mt-4">
        <Input label="Prime price, as members see it" name="price" defaultValue={s.primePrice ?? ""} maxLength={40} placeholder="$15 a month" />
        <Input label="One-on-one mentorship price" name="mentorship" defaultValue={s.mentorshipPrice ?? ""} maxLength={40} placeholder="$79" />
        <Input label="Currency of recorded payments" name="currency" defaultValue={s.currency} maxLength={3} hint="Three letters, like USD or PKR" required />
        <Input label="Chart checks a day, free account" name="free" type="number" min={0} max={1000} defaultValue={s.checks.free} required />
        <Input label="Chart checks a day, Prime" name="prime" type="number" min={0} max={1000} defaultValue={s.checks.prime} required />
        <button className="ef-btn ef-btn--gold">Save</button>
      </form>
      <p className="ef-small ef-dim mt-3">Which lessons are free is set on each module under Courses.</p>
    </>
  );
}
