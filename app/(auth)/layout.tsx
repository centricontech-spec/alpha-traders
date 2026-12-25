import type { Metadata } from "next";
import { Gate } from "@/components/dashboard/gate";
import "@/components/dashboard/member.css";

export const metadata: Metadata = {
  title: { default: "Sign in | Elite Forex Hub", template: "%s | Elite Forex Hub" },
  robots: { index: false, follow: false },
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <Gate>{children}</Gate>;
}
