import type { Metadata } from "next";
import { FedWatchScreen } from "@/components/dashboard/screens/fedwatch";

export const metadata: Metadata = { title: "FedWatch" };

export default function Page() {
  return <FedWatchScreen />;
}
