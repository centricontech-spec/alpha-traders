"use client";

import { useActionState, useState } from "react";
import { makeResetLink } from "@/app/admin/actions";

export function ResetLink({ userId }: { userId: number }) {
  const [state, action, busy] = useActionState(makeResetLink, {});
  const [copied, setCopied] = useState(false);
  const full = state.link ? `${window.location.origin}${state.link}` : "";
  return (
    <form action={action} className="grid justify-items-start gap-2">
      <input type="hidden" name="id" value={userId} />
      <button type="submit" className="ef-btn" disabled={busy}>
        Make a password link
      </button>
      {full && (
        <>
          <p className="ef-small break-all">{full}</p>
          <button
            type="button"
            className="ef-btn ef-btn--quiet"
            onClick={() => navigator.clipboard.writeText(full).then(() => setCopied(true))}
          >
            {copied ? "Copied" : "Copy"}
          </button>
          <p className="ef-small ef-dim">Send it to this person. It works once, for 24 hours.</p>
        </>
      )}
    </form>
  );
}
