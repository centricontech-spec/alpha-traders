import type { Metadata } from "next";
import { RowTools } from "@/components/admin/rows";
import { Head, type Search } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/auth";
import { rows } from "@/lib/server/db";
import { addTestimonial, showTestimonial } from "../../actions";

export const metadata: Metadata = { title: "Testimonials" };

export default async function Testimonials({ searchParams }: { searchParams: Promise<Search> }) {
  await requireStaff();
  const list = await rows<{ id: number; src: string; visible: number }>("SELECT id, src, visible FROM testimonials ORDER BY position, id");
  const back = "/admin/content/testimonials";
  return (
    <>
      <Head title="Testimonials" lead="The pictures on the front page, in this order." search={await searchParams} />
      <form action={addTestimonial} className="ef-well ad-row mt-4">
        <input type="file" name="image" accept="image/jpeg,image/png,image/webp" required aria-label="Picture" />
        <button className="ef-btn ef-btn--gold">Add picture</button>
      </form>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((t) => (
          <li key={t.id} className="ef-well grid gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={t.src} alt="Testimonial" className={`h-56 w-full rounded-[9px] object-contain ${t.visible ? "" : "opacity-40"}`} />
            <div className="ad-row">
              <form action={showTestimonial}>
                <input type="hidden" name="id" value={t.id} />
                <button className="ef-btn" name="visible" value={t.visible ? "0" : "1"}>
                  {t.visible ? "Hide" : "Show"}
                </button>
              </form>
              <RowTools table="testimonials" id={t.id} back={back} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
