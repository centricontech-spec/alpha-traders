import type { Metadata } from "next";
import { NewsScreen } from "@/components/dashboard/screens/news";

export const metadata: Metadata = { title: "Live news" };

export default function Page() {
  return <NewsScreen />;
}
