import type { Metadata } from "next";
import { RowTools } from "@/components/admin/rows";
import { VideoUpload } from "@/components/admin/video-upload";
import { Area, Check, Head, Input, type Search } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/auth";
import { rows } from "@/lib/server/db";
import { saveLesson, saveModule } from "../actions";

export const metadata: Metadata = { title: "Courses" };

type Module = { id: number; title: string; body: string; prime: number; published: number };
type Lesson = { id: number; module_id: number; title: string; video_url: string; bytes: number | null };

export default async function Courses({ searchParams }: { searchParams: Promise<Search> }) {
  await requireStaff();
  const [modules, lessons] = await Promise.all([
    rows<Module>("SELECT * FROM modules ORDER BY position, id"),
    rows<Lesson>(
      "SELECT l.id, l.module_id, l.title, l.video_url, v.bytes FROM lessons l LEFT JOIN lesson_videos v ON v.lesson_id = l.id ORDER BY l.position, l.id",
    ),
  ]);
  const back = "/admin/courses";
  const stored = lessons.reduce((sum, l) => sum + Number(l.bytes ?? 0), 0);

  return (
    <>
      <Head title="Courses" lead="Modules and lessons, in the order members see them." search={await searchParams} />
      <p className="ef-small ef-dim mt-3">
        Upload an MP4 or WebM to a lesson, or paste a link. An uploaded video is shown instead of the link, and only to signed-in members who may
        watch that lesson. Uploaded videos use {stored < 1e9 ? `${Math.ceil(stored / 1e6)} MB` : `${(stored / 1e9).toFixed(1)} GB`} of your hosting space.
      </p>
      {modules.map((m) => {
        const inside = lessons.filter((l) => l.module_id === m.id);
        return (
          <details key={m.id} className="ef-well mt-3">
            <summary className="flex cursor-pointer flex-wrap justify-between gap-2">
              <span className="font-medium">{m.title}</span>
              <span className="ef-small ef-dim">
                {inside.length} lessons · {m.prime ? "Prime" : "Free"}
                {m.published ? "" : " · hidden"}
              </span>
            </summary>
            <div className="mt-4 grid gap-4">
              <RowTools table="modules" id={m.id} back={back} />
              <ModuleForm module={m} />
              <h3 className="ef-h2">Lessons</h3>
              <ul className="ef-rows">
                {inside.map((l) => (
                  <li key={l.id} className="py-3">
                    <form action={saveLesson} className="ad-row">
                      <input type="hidden" name="id" value={l.id} />
                      <input type="hidden" name="module" value={m.id} />
                      <input className="ef-input !w-56" name="title" defaultValue={l.title} aria-label="Lesson title" maxLength={120} required />
                      <input className="ef-input !w-72" name="video" type="url" defaultValue={l.video_url} aria-label="Video link" placeholder="Video link" maxLength={500} />
                      <button className="ef-btn">Save</button>
                    </form>
                    <VideoUpload lesson={l.id} title={l.title} bytes={l.bytes === null ? null : Number(l.bytes)} />
                    <RowTools table="lessons" id={l.id} group={m.id} back={back} />
                  </li>
                ))}
              </ul>
              <form action={saveLesson} className="ad-row">
                <input type="hidden" name="module" value={m.id} />
                <input className="ef-input !w-56" name="title" placeholder="New lesson title" aria-label="New lesson title" maxLength={120} required />
                <input className="ef-input !w-72" name="video" type="url" placeholder="Video link (YouTube, Vimeo or .mp4)" aria-label="Video link" maxLength={500} />
                <button className="ef-btn ef-btn--gold">Add lesson</button>
              </form>
            </div>
          </details>
        );
      })}
      <section className="ef-well mt-6">
        <h2 className="ef-h2 mb-3">New module</h2>
        <ModuleForm />
      </section>
    </>
  );
}

function ModuleForm({ module: m }: { module?: Module }) {
  return (
    <form action={saveModule} className="ad-form">
      {m && <input type="hidden" name="id" value={m.id} />}
      <Input label="Title" name="title" defaultValue={m?.title} maxLength={120} required />
      <Area label="Description" name="body" defaultValue={m?.body} maxLength={600} />
      <Check label="Prime members only" name="prime" defaultChecked={m ? Boolean(m.prime) : true} />
      <Check label="Visible to members (add at least one lesson)" name="published" defaultChecked={m ? Boolean(m.published) : true} />
      <button className="ef-btn ef-btn--gold">{m ? "Save module" : "Add module"}</button>
    </form>
  );
}
