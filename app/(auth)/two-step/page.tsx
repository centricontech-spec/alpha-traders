import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { startTwoStep } from "@/app/actions/auth";
import { CodeForm } from "@/components/dashboard/screens/gate-forms";

export const metadata: Metadata = { title: "Set up two-step login" };

export default async function Page() {
  const setup = await startTwoStep();
  if (!setup) redirect("/admin");
  return (
    <>
      <h1 className="ef-h1">Set up two-step login</h1>
      <p className="ef-lead mt-1.5">
        The admin panel needs a second step. Scan this with Google Authenticator or a similar app, then type the code it shows.
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={setup.qr} alt="QR code for your authenticator app" width={220} height={220} className="mt-4 rounded-[10px]" />
      <p className="ef-small mt-2 break-all text-[color:var(--soft)]">Or type this key: {setup.secret}</p>
      <CodeForm setup />
    </>
  );
}
