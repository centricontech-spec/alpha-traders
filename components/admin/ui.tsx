import Link from "next/link";

const messages: Record<string, string> = {
  saved: "Saved.",
  deleted: "Deleted.",
  check: "Check what you typed. Nothing was changed.",
  missing: "That was not found.",
  owner: "Only the Owner can do that.",
  noaccount: "No member account has that email. Ask them to sign up first.",
  twice: "That member is already in this batch.",
  image: "Choose a JPG, PNG or WebP picture under 4 MB.",
  video: "Use a YouTube or Vimeo link, or a link that ends in .mp4.",
};

export type Search = Record<string, string | string[] | undefined>;

export function Head({ title, lead, search, children }: { title: string; lead?: string; search?: Search; children?: React.ReactNode }) {
  const code = String(search?.ok ?? search?.error ?? "");
  return (
    <>
      <header className="ad-head">
        <div>
          <h1 className="ef-h1">{title}</h1>
          {lead && <p className="ef-lead mt-1">{lead}</p>}
        </div>
        {children}
      </header>
      {messages[code] && (
        <p role="status" className={`ad-flash ${search?.error ? "ad-flash--bad" : ""}`}>
          {messages[code]}
        </p>
      )}
    </>
  );
}

export function Table({ columns, children, empty }: { columns: string[]; children: React.ReactNode; empty?: string | false }) {
  if (empty) return <p className="ef-well mt-4 ef-dim">{empty}</p>;
  return (
    <div className="ef-well ad-scroll mt-4">
      <table className="ad-table">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Input({ label, hint, ...props }: React.ComponentProps<"input"> & { label: string; hint?: string }) {
  return (
    <label className="ef-field">
      <span>{label}</span>
      <input {...props} className="ef-input" />
      {hint && <span className="ef-hint">{hint}</span>}
    </label>
  );
}

export function Area({ label, hint, ...props }: React.ComponentProps<"textarea"> & { label: string; hint?: string }) {
  return (
    <label className="ef-field">
      <span>{label}</span>
      <textarea {...props} className="ef-input" />
      {hint && <span className="ef-hint">{hint}</span>}
    </label>
  );
}

export function Check({ label, ...props }: React.ComponentProps<"input"> & { label: string }) {
  return (
    <label className="flex items-center gap-2.5">
      <input type="checkbox" className="ef-check" {...props} />
      {label}
    </label>
  );
}

/** A delete that takes two clicks, without a browser dialog. */
export function Confirm({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <details className="ad-confirm">
      <summary className="ef-btn ef-btn--quiet">{label}</summary>
      {children}
    </details>
  );
}

export function Pager({ page, more, href }: { page: number; more: boolean; href: (page: number) => string }) {
  if (page === 1 && !more) return null;
  return (
    <nav className="mt-4 flex gap-3" aria-label="Pages">
      {page > 1 && (
        <Link className="ef-btn" href={href(page - 1)}>
          Newer
        </Link>
      )}
      {more && (
        <Link className="ef-btn" href={href(page + 1)}>
          Older
        </Link>
      )}
    </nav>
  );
}

export const pageNumber = (search: Search) => Math.max(1, Math.min(10_000, Math.floor(Number(search.page) || 1)));

export const date = (value: string | Date | null) =>
  value ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(value)) : "—";

export const money = (amount: number, currency: string) => `${currency} ${amount.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
