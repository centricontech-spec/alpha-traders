import type { Metadata } from "next";
import { connection } from "next/server";
import { Area, Check, Head, Input, type Search } from "@/components/admin/ui";
import { fed, fedMeetings } from "@/lib/dashboard/fed";
import { requireStaff } from "@/lib/server/auth";
import { readSetting } from "@/lib/server/content";
import type { LiveFedData } from "@/lib/live/types";
import { saveFed } from "../../actions";

export const metadata: Metadata = { title: "Fed dates" };

const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

export default async function Fed({ searchParams }: { searchParams: Promise<Search> }) {
  await requireStaff();
  await connection();
  const saved = await readSetting<Pick<LiveFedData, "rate" | "last" | "statement" | "meetings"> & { on: boolean }>("fed");
  const value = saved ?? { on: false, rate: fed.rate, last: fed.last, statement: fed.statement, meetings: fedMeetings as LiveFedData["meetings"] };
  const meetings = value.meetings.map((m) => `${iso(m.y, m.fromMonth ?? m.m, m.from)} to ${iso(m.y, m.m, m.to)}`).join("\n");
  return (
    <>
      <Head
        title="Fed dates"
        lead="FedWatch normally reads the rate and dates from the Federal Reserve by itself. Use your own only when that is wrong."
        search={await searchParams}
      />
      <form action={saveFed} className="ef-well ad-form mt-4">
        <Check label="Use these instead of the automatic ones" name="on" defaultChecked={value.on} />
        <Input label="Rate, lower end (%)" name="from" type="number" step="0.01" min={0} max={30} defaultValue={value.rate.from} required />
        <Input label="Rate, upper end (%)" name="to" type="number" step="0.01" min={0} max={30} defaultValue={value.rate.to} required />
        <Input label="Date of the last decision" name="lastDate" defaultValue={value.last.date} maxLength={40} required />
        <Input label="What was decided" name="lastText" defaultValue={value.last.text} maxLength={300} required />
        <Input label="Link to the statement" name="statement" type="url" defaultValue={value.statement} maxLength={300} required />
        <Area label="Next meetings" name="meetings" defaultValue={meetings} rows={7} required hint="One per line: 2027-01-26 to 2027-01-27" />
        <button className="ef-btn ef-btn--gold">Save</button>
      </form>
    </>
  );
}
