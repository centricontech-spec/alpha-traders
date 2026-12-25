// The interest rate of the US central bank and its next meetings.
// Update `rate` after each meeting, from the statement on federalreserve.gov.

export const fed = {
  rate: { from: 4, to: 4.25 },
  last: { date: "9 December 2026", text: "Raised by 0.25 points. All 12 members voted for it." },
  statement: "https://www.federalreserve.gov/newsevents/pressreleases/monetary20261209a.htm",
  calendar: "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm",
  fedwatch: "https://www.cmegroup.com/markets/interest-rates/cme-fedwatch-tool.html",
};

/** The two days of each meeting; the decision comes on the second day at 2 pm in Washington. */
export const fedMeetings = [
  { y: 2027, m: 1, from: 26, to: 27 },
  { y: 2027, m: 3, from: 16, to: 17 },
  { y: 2027, m: 4, from: 27, to: 28 },
  { y: 2027, m: 6, from: 8, to: 9 },
  { y: 2027, m: 7, from: 27, to: 28 },
  { y: 2027, m: 9, from: 14, to: 15 },
];
