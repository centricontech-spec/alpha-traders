import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { publicLegal } from "@/lib/server/content";
import { terms } from "@/lib/legal";

export const metadata: Metadata = {
  title: `${terms.title} | Elite Forex Hub`,
  description: terms.description,
};

export default async function Page() {
  return <LegalPage doc={await publicLegal("terms-and-conditions")} />;
}
