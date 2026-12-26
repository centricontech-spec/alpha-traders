import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signOut } from "@/app/actions/auth";
import { requireUser } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Two-step login" };

// The code is never set up here: a password alone must not be enough to claim it.
export default async function Page() {
  const user = await requireUser();
  if (user.totp_on) redirect(user.role === "member" ? "/dashboard" : "/admin");
  return (
    <>
      <h1 className="ef-h1">Two-step login is not set up</h1>
      <p className="ef-lead mt-1.5">
        {user.role === "owner"
          ? "Add the Owner\u2019s authenticator key in the hosting settings, restart the site, then sign in again."
          : "Ask the Owner for your authenticator code, then sign in again."}
      </p>
      <form
        className="mt-5"
        action={async () => {
          "use server";
          await signOut();
          redirect("/login");
        }}
      >
        <button type="submit" className="ef-btn">
          Sign out
        </button>
      </form>
    </>
  );
}
