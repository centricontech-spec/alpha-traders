import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/server/auth";

export default async function Content() {
  await requireStaff();
  redirect("/admin/content/testimonials");
}
