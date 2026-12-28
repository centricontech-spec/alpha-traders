import { site } from "@/lib/content";
import { longDate } from "@/lib/dashboard/time";
import { LockIcon, TickIcon } from "../icons";
import { Page, PageHead } from "../ui";
import "../account.css";

const day = (date: string) => longDate(Date.parse(date), "UTC");

export function MentorshipScreen({
  mine,
  next,
  price,
  primePrice,
  email,
}: {
  mine: { name: string; opens: string } | null;
  next: { name: string; opens: string; open: boolean } | null;
  price: string | null;
  primePrice: string | null;
  email: string;
}) {
  const message = encodeURIComponent(
    `Hi, I want to pre-book one-on-one mentorship${next ? ` (${next.name})` : ""}. My account email is: ${email}`,
  );
  return (
    <Page>
      <PageHead title="Mentorship" lead="One-on-one guidance, taken in batches." />

      {mine ? (
        <section className="ef-well ef-mentor !p-6">
          <h2 className="ef-h2">You are in {mine.name}</h2>
          <p className="ef-lead mt-2">The batch is dated {day(mine.opens)}. The team adds you to its WhatsApp group.</p>
          <a href={site.whatsappUrl} target="_blank" rel="noreferrer" className="ef-btn mt-4">
            Message the team
          </a>
        </section>
      ) : (
        <section className="ef-well ef-mentor !p-6">
          <p className="flex items-center gap-2 text-[color:var(--soft)]">
            <LockIcon className="h-5 w-5 text-gold-hi" />
            {next ? next.name : "Next batch"}
          </p>
          <h2 className="ef-h1 mt-2">
            {!next ? "The next date will be announced here" : next.open ? "Enrollment is open" : `Enrollment opens ${day(next.opens)}`}
          </h2>
          {price && <p className="ef-figure ef-price mt-4 text-[2rem]">{price}</p>}
          <ul className="mt-4 grid gap-2.5">
            {[
              "Everything in Elite Forex Prime for 2 months",
              "One-on-one mentorship with your batch",
              `After that, keep Prime for ${primePrice ?? "the usual price"} if you want it`,
            ].map((line) => (
              <li key={line} className="flex gap-2.5">
                <TickIcon className="mt-0.5 h-5 w-5 flex-none text-gold-hi" />
                {line}
              </li>
            ))}
          </ul>
          <a href={`${site.whatsappUrl}?text=${message}`} target="_blank" rel="noreferrer" className="ef-btn ef-btn--gold mt-5 w-full sm:w-auto">
            Pre-book your slot now
          </a>
        </section>
      )}
    </Page>
  );
}
