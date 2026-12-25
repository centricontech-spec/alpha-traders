import type { Metadata } from "next";
import { CalendarScreen } from "@/components/dashboard/screens/calendar";

export const metadata: Metadata = { title: "News calendar" };

export default function Page() {
  return <CalendarScreen />;
}
