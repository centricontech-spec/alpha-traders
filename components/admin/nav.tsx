"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/actions/auth";

export function AdminNav({ owner }: { owner: boolean }) {
  const path = usePathname();
  const links = [
    ["/admin", "Overview"],
    ["/admin/users", "Users"],
    ...(owner ? [["/admin/payments", "Payments"]] : []),
    ["/admin/courses", "Courses"],
    ["/admin/content", "Site content"],
    ["/admin/support", "Support"],
    ...(owner
      ? [
          ["/admin/settings", "Settings"],
          ["/admin/team", "Admins"],
          ["/admin/log", "Activity log"],
        ]
      : []),
  ];
  return (
    <nav aria-label="Admin" className="ad-nav">
      {links.map(([href, name]) => (
        <Link key={href} href={href} aria-current={(href === "/admin" ? path === href : path.startsWith(href)) ? "page" : undefined}>
          {name}
        </Link>
      ))}
      <Link href="/dashboard">Member view</Link>
      <button type="button" onClick={async () => window.location.assign((await signOut()).go!)}>
        Sign out
      </button>
    </nav>
  );
}
