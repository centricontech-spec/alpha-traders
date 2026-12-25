import type { Metadata } from "next";
import { Shell } from "@/components/dashboard/shell";
import "@/components/dashboard/member.css";

export const metadata: Metadata = {
  title: { default: "Dashboard | Elite Forex Hub", template: "%s | Elite Forex Hub" },
  description: "Your market dashboard at Elite Forex Hub.",
  robots: { index: false, follow: false },
};

export default function MemberLayout({ children }: { children: React.ReactNode }) {
  return <Shell>{children}</Shell>;
}
