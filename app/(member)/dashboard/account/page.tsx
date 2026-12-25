import type { Metadata } from "next";
import { AccountScreen } from "@/components/dashboard/screens/account";

export const metadata: Metadata = { title: "Your account" };

export default function Page() {
  return <AccountScreen />;
}
