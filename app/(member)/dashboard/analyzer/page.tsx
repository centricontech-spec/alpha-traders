import type { Metadata } from "next";
import { AnalyzerScreen } from "@/components/dashboard/screens/analyzer";

export const metadata: Metadata = { title: "Chart analyzer" };

export default function Page() {
  return <AnalyzerScreen />;
}
