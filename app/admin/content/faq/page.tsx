import type { Metadata } from "next";
import { RowTools } from "@/components/admin/rows";
import { Area, Head, Input, type Search } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/auth";
import { rows } from "@/lib/server/db";
import { saveFaq } from "../../actions";

export const metadata: Metadata = { title: "FAQ" };

type Faq = { id: number; question: string; answer: string; words: string; link_name: string; link_href: string };

export default async function FaqPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireStaff();
  const list = await rows<Faq>("SELECT * FROM faq ORDER BY position, id");
  return (
    <>
      <Head title="FAQ" lead="The ready answers on the member Support screen." search={await searchParams} />
      {list.map((f) => (
        <details key={f.id} className="ef-well mt-3">
          <summary className="cursor-pointer font-medium">{f.question}</summary>
          <div className="mt-4 grid gap-4">
            <RowTools table="faq" id={f.id} back="/admin/content/faq" />
            <FaqForm faq={f} />
          </div>
        </details>
      ))}
      <section className="ef-well mt-6">
        <h2 className="ef-h2 mb-3">New answer</h2>
        <FaqForm />
      </section>
    </>
  );
}

function FaqForm({ faq: f }: { faq?: Faq }) {
  return (
    <form action={saveFaq} className="ad-form">
      {f && <input type="hidden" name="id" value={f.id} />}
      <Input label="Question" name="question" defaultValue={f?.question} maxLength={200} required />
      <Area label="Answer" name="answer" defaultValue={f?.answer} maxLength={2000} required />
      <Input label="Words that lead to this answer" name="words" defaultValue={f?.words} maxLength={500} hint="Separated by spaces" />
      <Input label="Link text (optional)" name="link_name" defaultValue={f?.link_name} maxLength={80} />
      <Input label="Link (optional)" name="link_href" defaultValue={f?.link_href} maxLength={300} hint="A page on this site, like /dashboard/prime, or an https address" />
      <button className="ef-btn ef-btn--gold">{f ? "Save answer" : "Add answer"}</button>
    </form>
  );
}
