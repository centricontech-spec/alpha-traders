"use client";

import { useActionState } from "react";
import { makeTwoStep } from "@/app/admin/actions";

export function TwoStepCode({ userId, has }: { userId: number; has: boolean }) {
  const [state, action, busy] = useActionState(makeTwoStep, {});
  return (
    <form action={action} className="grid justify-items-start gap-2">
      <input type="hidden" name="id" value={userId} />
      <button type="submit" className="ef-btn" disabled={busy}>
        {has ? "New two-step code" : "Make two-step code"}
      </button>
      {state.qr && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={state.qr} alt="QR code for the authenticator app" width={220} height={220} className="rounded-[10px]" />
          <p className="ef-small break-all">Or the key: {state.secret}</p>
          <p className="ef-small ef-dim">Give it to this admin in private. It is shown only now.</p>
        </>
      )}
    </form>
  );
}
