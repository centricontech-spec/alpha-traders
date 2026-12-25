import type { Metadata } from "next";
import { ChartScreen } from "@/components/dashboard/screens/chart";

export const metadata: Metadata = { title: "Live chart" };

export default function Page() {
  return <ChartScreen />;
}
