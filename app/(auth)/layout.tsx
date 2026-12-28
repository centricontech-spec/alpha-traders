import type { Metadata } from "next";
import { Suspense } from "react";
import { Gate } from "@/components/dashboard/gate";
import { Site } from "@/components/dashboard/site";
import "@/components/dashboard/member.css";
import "@/components/dashboard/account.css";

export const metadata: Metadata = {
  title: { default: "Sign in | Elite Forex Hub", template: "%s | Elite Forex Hub" },
  robots: { index: false, follow: false },
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense>
      <Site>
        <Gate>{children}</Gate>
      </Site>
    </Suspense>
  );
}
