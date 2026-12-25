import type { Metadata } from "next";
import { LearningScreen } from "@/components/dashboard/screens/learning";

export const metadata: Metadata = { title: "Lessons" };

export default function Page() {
  return <LearningScreen />;
}
