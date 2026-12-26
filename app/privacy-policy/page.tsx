import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { publicLegal } from "@/lib/server/content";
import { privacy } from "@/lib/legal";

export const metadata: Metadata = {
  title: `${privacy.title} | Elite Forex Hub`,
  description: privacy.description,
};

export default async function Page() {
  return <LegalPage doc={await publicLegal("privacy-policy")} />;
}
