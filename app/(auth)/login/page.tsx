import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SignInForm } from "@/components/dashboard/screens/gate-forms";
import { currentUser } from "@/lib/server/auth";
import { accountsOn } from "@/lib/server/db";
import { googleOn } from "@/lib/server/google";

export const metadata: Metadata = { title: "Sign in" };

const problems: Record<string, string> = {
  google: "Google sign-in did not finish. Try again.",
  blocked: "This account is blocked. Message the team.",
  many: "Too many tries. Wait 15 minutes and try again.",
};

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await connection();
  const user = accountsOn() ? await currentUser() : null;
  // Signed in already: no need to type the password again
  if (user) redirect(user.role === "member" ? "/dashboard" : "/admin");
  const { error } = await searchParams;
  return <SignInForm google={accountsOn() && googleOn()} problem={problems[String(error)]} />;
}
