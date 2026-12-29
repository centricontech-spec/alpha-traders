// Written answers for the Support screen, used when the AI assistant cannot answer.
// `topics`, the greeting and the handover message are copied from the assistant's own instructions
// (lib/server/support-instructions.txt), so change them together. `faq` is editable in the admin panel
// and follows the site's policies (lib/legal.ts).
import { site } from "@/lib/content";

export type Answer = {
  id: string;
  question: string;
  answer: string;
  link?: { name: string; href: string };
  /** Words that lead to this answer when a member types their own question */
  words: string[];
};

export const greeting =
  "Hi! I'm the Elite Forex Hub AI assistant. I can help with the Monthly Community, 1-on-1 Mentorship, payments, or basic trading questions. What would you like to know?";

export const handover = `I don't want to give you wrong information on this. Please message our team on WhatsApp: wa.me/923098601926 or email ${site.email}.`;

const whatsapp = { name: "Message the team on WhatsApp", href: site.whatsappUrl };

/** The quick buttons under the greeting */
export const topics: Answer[] = [
  {
    id: "community",
    question: "Monthly Community",
    answer:
      "$14.99 per month, on a private Discord server. You get daily bias before the market opens, key levels on gold and major pairs, trade ideas with entry logic and invalidation, recorded lectures, 2-3 live sessions each week hosted by Junaid Rizvi (Rizv), losing-trade breakdowns, and the members-only chats.",
    words: ["community", "monthly", "discord", "group"],
  },
  {
    id: "mentorship",
    question: "1-on-1 Mentorship",
    answer:
      "$79, paid once. You get 1-on-1 sessions with Junaid, the full 7-module curriculum (43 lessons), trade and journal reviews, a custom plan for your schedule, and priority support.",
    words: ["mentorship", "mentor", "coaching"],
  },
  {
    id: "join",
    question: "How to join",
    answer:
      "Create an account at eliteforexhub.com/signup, choose your plan, and complete the payment. You then get access to the private Discord.",
    link: { name: "See plans and how to pay", href: "/dashboard/prime" },
    words: ["join", "signup", "register"],
  },
  {
    id: "problem",
    question: "Payment or access problem",
    answer:
      "Please send your name, payment date and transaction reference on WhatsApp: wa.me/923098601926. If access isn't given within 48 hours and it isn't resolved, you can request a refund.",
    link: whatsapp,
    words: ["problem", "access", "paid", "login", "error"],
  },
  {
    id: "beginner",
    question: "I'm a beginner",
    answer:
      "Yes, you can join. The recorded lessons cover the learning side. Start with the free YouTube lessons and practise on a demo account before using real money. Trading carries high risk and you can lose money. Our content is for education only, not financial advice.",
    words: ["beginner", "newbie", "start"],
  },
];

export const faq: Answer[] = [
  {
    id: "difference",
    question: "What do I get with Prime?",
    answer:
      "A free account has the trading day, live charts, technicals, sentiment, the calendar, news, FedWatch and the basic lessons. Prime adds all premium lessons, your own trade journal and more chart checks every day.",
    link: { name: "Compare free and Prime", href: "/dashboard/prime" },
    words: ["prime", "premium", "free", "difference", "include", "plan", "price", "cost"],
  },
  {
    id: "upgrade",
    question: "How do I upgrade?",
    answer:
      "Open Elite Forex Prime in the menu and send the team a message from there. They confirm your payment and switch Prime on for your account.",
    link: { name: "Open Elite Forex Prime", href: "/dashboard/prime" },
    words: ["upgrade", "pay", "payment", "buy", "join", "easypaisa", "jazzcash", "card", "bank"],
  },
  {
    id: "cancel",
    question: "How do I cancel?",
    answer:
      "Do not renew, or message the team at any time. Your access stays open until the end of the period you paid for, and you are not charged again.",
    link: { name: "Read the refund policy", href: "/refund-policy" },
    words: ["cancel", "stop", "renew", "renewal", "end", "subscription"],
  },
  {
    id: "refund",
    question: "Can I get a refund?",
    answer:
      "Not once access has been given. You do get your money back if you were charged twice, charged the wrong amount, or did not get access within 48 hours. Message the team within 7 days of the payment, with your name, the date and the transaction reference.",
    link: { name: "Read the refund policy", href: "/refund-policy" },
    words: ["refund", "money", "back", "charged", "twice", "wrong", "amount"],
  },
  {
    id: "analyzer",
    question: "How does the chart analyzer work?",
    answer:
      "Add a screenshot of a chart. You get the trend, the key levels and the reason in simple words. Show the pair name and the timeframe in the picture. The AI can be wrong, so use it as a second opinion.",
    link: { name: "Open the chart analyzer", href: "/dashboard/analyzer" },
    words: ["analyzer", "analyser", "ai", "screenshot", "chart", "upload", "picture", "check"],
  },
  {
    id: "hours",
    question: "When is the market open?",
    answer:
      "From Sunday 5 pm to Friday 5 pm in New York. Home shows today's sessions in your own time zone, and you can change the time zone in your account.",
    link: { name: "See today's sessions", href: "/dashboard" },
    words: ["open", "close", "hours", "time", "session", "weekend", "market", "timezone", "zone"],
  },
  {
    id: "advice",
    question: "Is this financial advice?",
    answer:
      "No. Everything here is for education. Trading forex and gold carries a high level of risk, and you decide on your own trades. Only trade with money you can afford to lose.",
    link: { name: "Read the terms", href: "/terms-and-conditions" },
    words: ["advice", "risk", "signal", "signals", "guarantee", "profit", "loss", "safe"],
  },
];

/** The best answer for a typed question, or null when nothing fits. */
export function findAnswer(text: string, list: Answer[] = faq): Answer | null {
  const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  let best: Answer | null = null;
  let most = 0;
  for (const a of list) {
    const score = words.reduce((n, w) => n + (a.words.some((k) => w === k || (k.length > 4 && w.startsWith(k))) ? 1 : 0), 0);
    if (score > most) {
      most = score;
      best = a;
    }
  }
  return best;
}
