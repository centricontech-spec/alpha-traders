"use client";

import Link from "next/link";
import { site } from "@/lib/content";
import { useMember } from "@/lib/dashboard/member";
import { useSite } from "@/lib/dashboard/site-data";
import { longDate } from "@/lib/dashboard/time";
import { TickIcon } from "../icons";
import { Page, PageHead } from "../ui";
import "../account.css";

const message = encodeURIComponent("Hi, I want to join Elite Forex Prime. My account email is: ");

const rowsFor = (checks: { free: number; prime: number }): { name: string; free: string | boolean; prime: string | boolean }[] => [
  { name: "Trading day, live charts and technicals", free: true, prime: true },
  { name: "Sentiment, news calendar, live news and FedWatch", free: true, prime: true },
  { name: "Basic lessons", free: true, prime: true },
  { name: "Premium lessons", free: false, prime: true },
  { name: "Your own trade journal", free: false, prime: true },
  { name: "Chart analyzer", free: `${checks.free} ${checks.free === 1 ? "check" : "checks"} a day`, prime: `${checks.prime} checks a day` },
  { name: "Prime channels on Discord", free: false, prime: true },
];

export function PrimeScreen() {
  const { plan, primeUntil } = useMember();
  const member = plan === "prime";
  const { primePrice, mentorshipPrice, checks } = useSite();
  const rows = rowsFor(checks);
  return (
    <Page>
      <PageHead
        title={member ? "You are a Prime member" : "Elite Forex Prime"}
        lead={
          member
            ? `Everything below is open for you${primeUntil ? ` until ${longDate(Date.parse(primeUntil), "UTC")}` : ""}.`
            : "Everything in the free account, plus the parts that help you build your own process."
        }
      />

      <div className="mt-7 grid items-start gap-x-12 gap-y-9 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="[&>th]:py-3 [&>th]:font-normal">
              <th className="text-[color:var(--soft)]">What you get</th>
              <th className="w-28 px-3 text-center text-[color:var(--soft)] max-sm:w-20">Free</th>
              <th className="w-36 rounded-t-[12px] bg-[rgb(240_217_163/0.14)] px-3 text-center font-medium! text-[#fff4da] max-sm:w-24">Prime</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.name} className="border-t border-[rgb(255_236_196/0.1)] [&>td]:py-3.5">
                <th scope="row" className="py-3.5 pr-4 font-normal">
                  {r.name}
                </th>
                <Cell value={r.free} />
                <Cell value={r.prime} prime last={i === rows.length - 1} />
              </tr>
            ))}
          </tbody>
        </table>

        <div className="grid gap-4">
        {!member && (
          <section className="ef-well !p-6">
            <h2 className="ef-h2">Join Prime</h2>
            <p className="ef-figure ef-price mt-2 text-[2rem]">{primePrice ?? "Ask us for the price"}</p>
            <ol className="ef-rows mt-4 list-inside list-decimal text-[color:var(--soft)] marker:text-gold-hi">
              <li className="py-2.5">Message the team on WhatsApp.</li>
              <li className="py-2.5">Pay the way they show you.</li>
              <li className="py-2.5">They switch Prime on for your account.</li>
            </ol>
            <a href={`${site.whatsappUrl}?text=${message}`} target="_blank" rel="noreferrer" className="ef-btn ef-btn--gold mt-4 w-full">
              Continue on WhatsApp
            </a>
            <p className="ef-small mt-4 text-[color:var(--soft)]">
              Payments are not refunded once access is given.{" "}
              <Link href="/refund-policy" className="ef-link !inline">
                Refund policy
              </Link>
            </p>
          </section>
        )}
          <section className="ef-well !p-6">
            <h2 className="ef-h2">One-on-one mentorship</h2>
            {mentorshipPrice && <p className="ef-figure ef-price mt-2 text-[2rem]">{mentorshipPrice}</p>}
            <p className="mt-2 text-[color:var(--soft)]">Everything in Prime for 2 months, plus one-on-one mentorship in a batch.</p>
            <Link href="/dashboard/mentorship" className="ef-btn mt-4 w-full">
              See the next batch
            </Link>
          </section>
        </div>
      </div>
      <p className="ef-small mt-9 max-w-[70ch] text-[color:var(--soft)]">
        Prime is for learning. It is not financial advice, and it does not promise any result. Trading gold and forex can lose you money.
      </p>
    </Page>
  );
}

function Cell({ value, prime = false, last = false }: { value: string | boolean; prime?: boolean; last?: boolean }) {
  return (
    <td className={`px-3 text-center ${prime ? `bg-[rgb(240_217_163/0.14)] ${last ? "rounded-b-[12px]" : ""}` : "text-[color:var(--soft)]"}`}>
      {value === true ? (
        <>
          <TickIcon className={`mx-auto h-5 w-5 ${prime ? "text-[color:var(--candle)]" : ""}`} />
          <span className="sr-only">Yes</span>
        </>
      ) : value === false ? (
        <>
          <span aria-hidden="true" className="mx-auto block h-px w-3 bg-current opacity-50" />
          <span className="sr-only">No</span>
        </>
      ) : (
        <span className="ef-small">{value}</span>
      )}
    </td>
  );
}
