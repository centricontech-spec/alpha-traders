import type { Metadata } from "next";
import { RowTools } from "@/components/admin/rows";
import { Area, Head, Input, type Search } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/auth";
import { rows } from "@/lib/server/db";
import { saveHeadline } from "../../actions";

export const metadata: Metadata = { title: "Headlines" };

type Headline = { id: number; day: string; title: string; summary: string; source: string; href: string; about: string };

export default async function Headlines({ searchParams }: { searchParams: Promise<Search> }) {
  await requireStaff();
  const list = await rows<Headline>("SELECT * FROM headlines ORDER BY day DESC, id DESC LIMIT 40");
  return (
    <>
      <Head title="Headlines" lead="Market news on Home and Live news. Members see only what you add here." search={await searchParams} />
      <section className="ef-well mt-4">
        <h2 className="ef-h2 mb-3">New headline</h2>
        <HeadlineForm />
      </section>
      {list.map((h) => (
        <details key={h.id} className="ef-well mt-3">
          <summary className="cursor-pointer">
            <span className="ef-dim">{h.day}</span> {h.title}
          </summary>
          <div className="mt-4 grid gap-4">
            <RowTools table="headlines" id={h.id} back="/admin/content/headlines" order={false} />
            <HeadlineForm headline={h} />
          </div>
        </details>
      ))}
    </>
  );
}

function HeadlineForm({ headline: h }: { headline?: Headline }) {
  return (
    <form action={saveHeadline} className="ad-form">
      {h && <input type="hidden" name="id" value={h.id} />}
      <Input label="Date" name="day" type="date" defaultValue={h?.day ?? new Date().toISOString().slice(0, 10)} required />
      <Input label="Headline" name="title" defaultValue={h?.title} maxLength={200} required />
      <Area label="Summary" name="summary" defaultValue={h?.summary} maxLength={600} />
      <Input label="Source" name="source" defaultValue={h?.source} maxLength={80} />
      <Input label="Link to the story" name="href" type="url" defaultValue={h?.href} maxLength={500} required />
      <label className="ef-field">
        <span>About</span>
        <select className="ef-input" name="about" defaultValue={h?.about ?? "XAU"}>
          <option value="XAU">Gold</option>
          <option value="USD">USD</option>
          <option value="EUR">EUR</option>
          <option value="GBP">GBP</option>
        </select>
      </label>
      <button className="ef-btn ef-btn--gold">{h ? "Save headline" : "Add headline"}</button>
    </form>
  );
}
