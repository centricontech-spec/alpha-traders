import type { Metadata } from "next";
import { CodeForm } from "@/components/dashboard/screens/gate-forms";

export const metadata: Metadata = { title: "Two-step login" };

export default function Page() {
  return (
    <>
      <h1 className="ef-h1">Two-step login</h1>
      <p className="ef-lead mt-1.5">Type the code that your authenticator app shows for Elite Forex Hub.</p>
      <CodeForm />
    </>
  );
}
