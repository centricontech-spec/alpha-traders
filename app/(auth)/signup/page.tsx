import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SignUpForm } from "@/components/dashboard/screens/gate-forms";
import { currentUser } from "@/lib/server/auth";
import { accountsOn } from "@/lib/server/db";
import { googleOn } from "@/lib/server/google";

export const metadata: Metadata = { title: "Create your free account" };

export default async function Page() {
  // The keys are read when the page is asked for, not when the site is built
  await connection();
  // Already signed in: straight to the dashboard
  if (accountsOn() && (await currentUser())) redirect("/dashboard");
  return <SignUpForm google={accountsOn() && googleOn()} />;
}
