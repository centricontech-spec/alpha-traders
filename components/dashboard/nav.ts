import {
  AnalyzerIcon,
  CalendarIcon,
  ChartIcon,
  HomeIcon,
  JournalIcon,
  LessonsIcon,
  MentorIcon,
  NewsIcon,
  PrimeIcon,
  RateIcon,
  SupportIcon,
} from "./icons";
import type { Light } from "./flow";

type View = Pick<Light, "x" | "y">;

export type NavItem = {
  href: string;
  name: string;
  /** Shorter name for the slim side menu and for the bar at the bottom of a phone */
  short?: string;
  icon: typeof HomeIcon;
  prime?: boolean;
  /** The part of the gold cloth behind this screen */
  view: View;
};

export const navGroups: { name?: string; items: NavItem[] }[] = [
  { items: [{ href: "/dashboard", name: "Home", icon: HomeIcon, view: { x: 0, y: 0 } }] },
  {
    name: "Markets",
    items: [
      { href: "/dashboard/chart", name: "Live chart", short: "Chart", icon: ChartIcon, view: { x: 0.3, y: 0.06 } },
      {
        href: "/dashboard/analyzer",
        name: "Chart analyzer",
        short: "Analyzer",
        icon: AnalyzerIcon,
        view: { x: 0.44, y: -0.1 },
      },
    ],
  },
  {
    name: "Fundamentals",
    items: [
      { href: "/dashboard/calendar", name: "Calendar", icon: CalendarIcon, view: { x: -0.26, y: 0.1 } },
      { href: "/dashboard/news", name: "Live news", short: "News", icon: NewsIcon, view: { x: -0.36, y: -0.04 } },
      { href: "/dashboard/fedwatch", name: "FedWatch", icon: RateIcon, view: { x: -0.18, y: -0.18 } },
    ],
  },
  {
    name: "Learning",
    items: [
      { href: "/dashboard/learning", name: "Lessons", icon: LessonsIcon, view: { x: 0.12, y: 0.24 } },
      { href: "/dashboard/journal", name: "Journal", icon: JournalIcon, prime: true, view: { x: 0.24, y: 0.34 } },
      { href: "/dashboard/mentorship", name: "Mentorship", icon: MentorIcon, prime: true, view: { x: 0.06, y: 0.4 } },
    ],
  },
  {
    items: [
      { href: "/dashboard/prime", name: "Elite Forex Prime", short: "Prime", icon: PrimeIcon, view: { x: -0.08, y: 0.3 } },
      { href: "/dashboard/support", name: "Support", icon: SupportIcon, view: { x: 0.5, y: 0.18 } },
    ],
  },
];

export const navItems = navGroups.flatMap((g) => g.items);
export const accountView: View = { x: 0.18, y: -0.24 };

const at = (href: string) => navItems.find((i) => i.href === href)!;
/** The bar at the bottom of a phone. The fifth place opens the full menu. */
export const tabItems = ["/dashboard", "/dashboard/chart", "/dashboard/analyzer", "/dashboard/news"].map(at);
