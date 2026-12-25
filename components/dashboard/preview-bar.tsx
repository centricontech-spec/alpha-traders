"use client";

import { useEffect } from "react";
import { applyMoment, previewMoment, showMoment } from "@/lib/dashboard/clock";
import { memberStore, useMember } from "@/lib/dashboard/member";
import { Segmented } from "./ui";

/** Only here until accounts exist: look at the dashboard as a free or a Prime member, now or at a busy hour. */
export function PreviewBar() {
  const { plan } = useMember();
  const moment = previewMoment.use();

  useEffect(() => applyMoment(moment), [moment]);

  return (
    <section className="ef-preview" aria-label="Preview settings">
      <p>Preview as</p>
      <Segmented
        label="See the dashboard as"
        value={plan}
        options={[
          { id: "free", name: "Free" },
          { id: "prime", name: "Prime" },
        ]}
        onChange={(next) => memberStore.set((m) => ({ ...m, plan: next }))}
      />
      <Segmented
        label="Time"
        value={moment}
        options={[
          { id: "now", name: "Now" },
          {
            id: "busy",
            name: (
              <>
                <span className="ef-long">Busy hour</span>
                <span className="ef-short">Busy</span>
              </>
            ),
          },
        ]}
        onChange={showMoment}
      />
    </section>
  );
}
