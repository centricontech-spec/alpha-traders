"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useNow } from "@/lib/dashboard/clock";
import { useZone } from "@/lib/dashboard/member";
import { marketNow } from "@/lib/dashboard/sessions";
import { Brand, Scene } from "./scene";

const views: Record<string, { x: number; y: number }> = {
  "/signup": { x: -0.2, y: -0.35 },
  "/login": { x: 0.05, y: -0.35 },
  "/reset-password": { x: -0.5, y: -0.35 },
};

/** The door to the member area: what the market is doing on the left, the form on the right. */
export function Gate({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const now = useNow();
  const zone = useZone();
  const market = now !== null && zone ? marketNow(now, zone) : null;

  // Sign-up is just the name and the form
  const solo = path === "/signup";

  return (
    <Scene view={views[path] ?? views["/signup"]}>
      <div className={`ef-slab ef-gate ${solo ? "ef-gate--solo" : ""}`} data-glass="">
        {!solo && (
          <aside className="ef-gate-side" data-glass-side="">
            <Brand href="/" />
            {path === "/login" && <Image src="/logo-mark.png" alt="" width={513} height={398} className="ef-gate-mark" priority />}
            <div className="ef-gate-market">
              <p className="ef-h1">{market?.title}</p>
              <p className="mt-2 text-pretty text-[color:var(--soft)]">{market?.next}</p>
            </div>
          </aside>
        )}
        <main className="ef-gate-main">
          <div className="m-auto w-full max-w-[24rem]">
            {solo && (
              <div className="ef-gate-name">
                <Brand href="/" />
              </div>
            )}
            {children}
          </div>
        </main>
      </div>
    </Scene>
  );
}
