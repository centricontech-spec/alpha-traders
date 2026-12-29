// Answers for the Support screen. They follow the site's own policies (lib/legal.ts), so change both together.
// The buttons on that screen show these as written. The AI assistant reads them too, with the rest of the
// site's text (lib/server/support-knowledge.ts).

export type Answer = {
  id: string;
  question: string;
  answer: string;
  link?: { name: string; href: string };
  /** Words that lead to this answer when a member types their own question */
  words: string[];
};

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
