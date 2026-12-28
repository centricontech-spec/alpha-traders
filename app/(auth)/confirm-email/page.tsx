import type { Metadata } from "next";
import { ConfirmEmailForm } from "@/components/dashboard/screens/gate-forms";

export const metadata: Metadata = { title: "Confirm your email", referrer: "no-referrer" };

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return <ConfirmEmailForm token={String(token ?? "")} />;
}
