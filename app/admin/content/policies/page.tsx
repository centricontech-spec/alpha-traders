import type { Metadata } from "next";
import Link from "next/link";
import { Area, Confirm, Head, Input, type Search } from "@/components/admin/ui";
import { legalDocs } from "@/lib/legal";
import { requireStaff } from "@/lib/server/auth";
import { readSetting } from "@/lib/server/content";
import { docToText } from "@/lib/server/legal-text";
import { savePolicy } from "../../actions";

export const metadata: Metadata = { title: "Policy pages" };

export default async function Policies({ searchParams }: { searchParams: Promise<Search> }) {
  await requireStaff();
  const search = await searchParams;
  const doc = legalDocs.find((d) => d.slug === search.page) ?? legalDocs[0];
  const saved = await readSetting<{ text: string; effective: string }>(`legal:${doc.slug}`);
  return (
    <>
      <Head title="Policy pages" lead="Privacy, terms and refunds." search={search} />
      <div className="ad-row mt-4">
        {legalDocs.map((d) => (
          <Link key={d.slug} href={`/admin/content/policies?page=${d.slug}`} className={`ef-btn ${d === doc ? "ef-btn--gold" : ""}`}>
            {d.short}
          </Link>
        ))}
      </div>
      <form key={doc.slug} action={savePolicy} className="ef-well ad-form mt-4 !max-w-none">
        <input type="hidden" name="slug" value={doc.slug} />
        <Input label="Effective date" name="effective" defaultValue={saved?.effective ?? doc.effective} maxLength={40} required />
        <Area
          label="Text"
          name="text"
          defaultValue={saved?.text ?? docToText(doc)}
          rows={24}
          required
          hint='"## " starts a heading. "- " makes a list item. Leave an empty line between paragraphs.'
        />
        <button className="ef-btn ef-btn--gold">Save page</button>
      </form>
      {saved && (
        <div className="mt-3">
          <Confirm label="Go back to the original text">
            <form action={savePolicy}>
              <input type="hidden" name="slug" value={doc.slug} />
              <button className="ef-btn" name="what" value="original">
                Yes, drop my edits
              </button>
            </form>
          </Confirm>
        </div>
      )}
    </>
  );
}
