import type { Metadata } from "next";
import { PrimeScreen } from "@/components/dashboard/screens/prime";

export const metadata: Metadata = { title: "Elite Forex Prime" };

export default function Page() {
  return <PrimeScreen />;
}
