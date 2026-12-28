import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SiteProvider, emptyData, type SiteData } from "@/lib/dashboard/site-data";
import { currentUser, isPrime, requireUser } from "@/lib/server/auth";
import { getFaq, getHeadlines, getModules, getSettings } from "@/lib/server/content";
import { accountsOn } from "@/lib/server/db";

/** Reads who is signed in and the editable content, for the client screens below it. */
export async function Site({ children, signedIn = false }: { children: React.ReactNode; signedIn?: boolean }) {
  // Always at request time, never baked into the build
  await connection();
  let data: SiteData = emptyData;
  // Without a database nobody can be signed in, so the member area stays closed
  if (!accountsOn() && signedIn) redirect("/login");
  if (accountsOn()) {
    const user = signedIn ? await requireUser() : await currentUser();
    if (signedIn && !user) redirect("/login");
    const prime = Boolean(user && isPrime(user.prime_until));
    const [settings, modules, faq, headlines] = await Promise.all([getSettings(), getModules(prime), getFaq(), getHeadlines()]);
    data = {
      member: user && {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        plan: prime ? "prime" : "free",
        primeUntil: prime ? user.prime_until : null,
        staff: user.role !== "member",
      },
      modules,
      faq,
      headlines,
      primePrice: settings.primePrice,
      mentorshipPrice: settings.mentorshipPrice,
      checks: settings.checks,
    };
  }
  return <SiteProvider data={data}>{children}</SiteProvider>;
}
