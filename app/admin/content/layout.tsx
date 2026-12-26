import Link from "next/link";

const parts = [
  ["testimonials", "Testimonials"],
  ["faq", "FAQ"],
  ["headlines", "Headlines"],
  ["fed", "Fed dates"],
  ["policies", "Policy pages"],
];

export default function ContentLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <nav aria-label="Site content" className="ad-row mb-5">
        {parts.map(([path, name]) => (
          <Link key={path} href={`/admin/content/${path}`} className="ef-btn">
            {name}
          </Link>
        ))}
      </nav>
      {children}
    </>
  );
}
