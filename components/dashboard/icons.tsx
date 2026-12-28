import type { SVGProps } from "react";

// Drawn on the same 24 grid and stroke as components/icons.tsx.
type IconProps = SVGProps<SVGSVGElement>;

function icon(children: React.ReactNode, extra?: IconProps) {
  return function Icon(props: IconProps) {
    return (
      <svg
        width={20}
        height={20}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        {...extra}
        {...props}
      >
        {children}
      </svg>
    );
  };
}

// The four sessions as overlapping sheets, the same picture as on Home
export const HomeIcon = icon(
  <>
    <rect x="3" y="5" width="10" height="8" rx="1.6" />
    <path d="M13 9h6.4A1.6 1.6 0 0 1 21 10.6v6.8a1.6 1.6 0 0 1-1.6 1.6h-6.8A1.6 1.6 0 0 1 11 17.4V13" />
  </>,
);
export const ChartIcon = icon(
  <>
    <path d="M7 4v3M7 15v4M17 5v4M17 16v3" />
    <rect x="4.5" y="7" width="5" height="8" rx="1" />
    <rect x="14.5" y="9" width="5" height="7" rx="1" />
  </>,
);
export const AnalyzerIcon = icon(
  <>
    <path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16" />
    <path d="m7.5 14.5 3-3.5 2.5 2 3.5-4.5" />
  </>,
);
export const CalendarIcon = icon(
  <>
    <rect x="4" y="5.5" width="16" height="14.5" rx="2" />
    <path d="M4 10h16M8.5 3.5v3.5M15.5 3.5v3.5M8 14h3M8 17h6" />
  </>,
);
export const NewsIcon = icon(
  <>
    <path d="M4 6.5A1.5 1.5 0 0 1 5.5 5h10A1.5 1.5 0 0 1 17 6.5V19H6a2 2 0 0 1-2-2V6.5Z" />
    <path d="M17 9h1.5A1.5 1.5 0 0 1 20 10.5V17a2 2 0 0 1-2 2h-1M7.5 9h6M7.5 12.5h6M7.5 16h3.5" />
  </>,
);
export const RateIcon = icon(
  <>
    <path d="M4 20h16M5.5 17v-6M10 17v-6M14 17v-6M18.5 17v-6M4 8.5 12 4l8 4.5H4Z" />
  </>,
);
export const LessonsIcon = icon(
  <>
    <rect x="3.5" y="5" width="17" height="12" rx="2" />
    <path d="m10.5 8.5 4 2.5-4 2.5v-5ZM8 20h8" />
  </>,
);
export const JournalIcon = icon(
  <>
    <path d="M6.5 4H17a1.5 1.5 0 0 1 1.5 1.5V20H6.5A1.5 1.5 0 0 1 5 18.5v-13A1.5 1.5 0 0 1 6.5 4Z" />
    <path d="M8.5 4v16M11.5 9h4M11.5 12.5h4" />
  </>,
);
// A teacher and a learner
export const MentorIcon = icon(
  <>
    <circle cx="9" cy="8" r="3.25" />
    <path d="M3.5 19.5c.6-3.3 2.7-5 5.5-5s4.9 1.7 5.5 5M16 6.5a3 3 0 0 1 0 5.6M17.5 14.8c1.7.7 2.7 2.3 3 4.7" />
  </>,
);
// The rising arrow of the logo
export const PrimeIcon = icon(<path d="m4 18 5.5-6.5 3 2.5L19 6.5M13.5 6H19.5v6" />);
export const SupportIcon = icon(
  <>
    <path d="M4.5 5.5h15v11H11l-4.5 3.5v-3.5h-2v-11Z" />
    <path d="M10 9.2c.3-.9 1-1.4 2-1.4 1.2 0 2 .7 2 1.7 0 1.3-1.9 1.4-1.9 2.7M12.1 14.1v.1" />
  </>,
);
export const MoreIcon = icon(<path d="M5 7h14M5 12h14M5 17h9" />);
export const LockIcon = icon(
  <>
    <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
  </>,
);
export const UploadIcon = icon(<path d="M12 15V5M8 8.5 12 4.5l4 4M5 14.5V18a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 18v-3.5" />);
export const UpIcon = icon(<path d="M7 17 17 7M9 7h8v8" />, { strokeWidth: 2 });
export const DownIcon = icon(<path d="m7 7 10 10M17 9v8H9" />, { strokeWidth: 2 });
export const PlayIcon = icon(<path d="M8.5 6.2v11.6a.7.7 0 0 0 1.05.6l9.4-5.8a.7.7 0 0 0 0-1.2l-9.4-5.8a.7.7 0 0 0-1.05.6Z" />, {
  fill: "currentColor",
  stroke: "none",
});
export const PauseIcon = icon(<path d="M9 6.5v11M15 6.5v11" />, { strokeWidth: 2.4 });
export const TickIcon = icon(<path d="m6 12.5 4 4L18 8" />, { strokeWidth: 2 });
export const CrossIcon = icon(<path d="m7 7 10 10M17 7 7 17" />);
export const OutsideIcon = icon(<path d="M13 5h6v6M19 5l-8.5 8.5M10 6H6.5A1.5 1.5 0 0 0 5 7.5v10A1.5 1.5 0 0 0 6.5 19h10a1.5 1.5 0 0 0 1.5-1.5V14" />);
export const ChevronIcon = icon(<path d="m9 6 6 6-6 6" />);
export const EyeIcon = icon(
  <>
    <path d="M3 12c2-3.8 5.2-5.7 9-5.7s7 1.9 9 5.7c-2 3.8-5.2 5.7-9 5.7S5 15.8 3 12Z" />
    <circle cx="12" cy="12" r="2.6" />
  </>,
);
export const EyeOffIcon = icon(
  <path d="M4 4l16 16M9.5 6.6c.8-.2 1.6-.3 2.5-.3 3.8 0 7 1.9 9 5.7-.7 1.3-1.5 2.4-2.5 3.3M6 8.2C4.8 9.2 3.8 10.5 3 12c2 3.8 5.2 5.7 9 5.7 1.3 0 2.5-.2 3.6-.7M10.2 10.2a2.6 2.6 0 0 0 3.6 3.6" />,
);
export const SendIcon = icon(<path d="M5 12h13M12.5 6.5 18 12l-5.5 5.5" />);
export const BinIcon = icon(<path d="M5 7h14M10 7V5h4v2M7 7l.8 12h8.4L17 7M10.5 10.5v5.5M13.5 10.5v5.5" />);

/** News impact as signal strength: one, two or three bars. Never colour alone. */
export function ImpactIcon({ level, className = "" }: { level: 1 | 2 | 3; className?: string }) {
  return (
    <svg viewBox="0 0 14 12" width="14" height="12" data-level={level} className={`ef-impact ${className}`} aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <rect key={i} x={i * 5} y={8 - i * 4} width="3.5" height={4 + i * 4} rx="1" opacity={i < level ? 1 : 0.24} />
      ))}
    </svg>
  );
}

export const impactName = { 1: "Low impact", 2: "Medium impact", 3: "High impact" } as const;
