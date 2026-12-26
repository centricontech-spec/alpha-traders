import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { publicLegal } from "@/lib/server/content";
import { refund } from "@/lib/legal";

export const metadata: Metadata = {
  title: `${refund.title} | Elite Forex Hub`,
  description: refund.description,
};

export default async function Page() {
  return <LegalPage doc={await publicLegal("refund-policy")} />;
}
