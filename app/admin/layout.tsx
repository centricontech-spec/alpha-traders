import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/nav";
import { Brand } from "@/components/dashboard/scene";
import { requireStaff } from "@/lib/server/auth";
import { seedContent } from "@/lib/server/content";
import { accountsOn } from "@/lib/server/db";
import "@/components/dashboard/member.css";
import "@/components/admin/admin.css";

export const metadata: Metadata = {
  title: { default: "Admin | Elite Forex Hub", template: "%s | Admin" },
  robots: { index: false, follow: false },
};

// The layout only draws the frame. Every page and action checks the role itself.
async function Frame({ children }: { children: React.ReactNode }) {
  await connection();
  if (!accountsOn()) {
    return (
      <div className="ad-shell">
        <p>The admin panel needs a database. Set DATABASE_URL and see ADMIN_SETUP.md.</p>
      </div>
    );
  }
  const user = await requireStaff();
  await seedContent();
  return (
    <div className="ad-shell">
      <aside className="ad-side">
        <Brand href="/admin" />
        <AdminNav owner={user.role === "owner"} />
      </aside>
      <main className="ad-main">{children}</main>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="ef-scene">
      <Suspense fallback={<p className="ad-shell">Loading…</p>}>
        <Frame>{children}</Frame>
      </Suspense>
    </div>
  );
}
