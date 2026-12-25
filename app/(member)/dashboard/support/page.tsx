import type { Metadata } from "next";
import { SupportScreen } from "@/components/dashboard/screens/support";

export const metadata: Metadata = { title: "Support" };

export default function Page() {
  return <SupportScreen />;
}
