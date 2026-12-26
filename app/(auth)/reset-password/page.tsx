import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/dashboard/screens/gate-forms";

export const metadata: Metadata = { title: "Reset your password", referrer: "no-referrer" };

export default async function Page({ searchParams }: PageProps<"/reset-password">) {
  const { token } = await searchParams;
  return <ResetPasswordForm token={typeof token === "string" ? token : undefined} />;
}
