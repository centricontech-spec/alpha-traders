import type { Metadata } from "next";
import { SignUpForm } from "@/components/dashboard/screens/gate-forms";

export const metadata: Metadata = { title: "Create your free account" };

export default function Page() {
  return <SignUpForm />;
}
