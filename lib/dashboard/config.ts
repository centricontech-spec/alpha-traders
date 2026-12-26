// Switches for the member area, in one place. The price and the check limits can be changed in the admin panel.

/**
 * NEXT_PUBLIC_DASHBOARD_PREVIEW=1 draws sample tiles where the live TradingView widgets go.
 * Leave it unset to load the real widgets.
 */
export const sampleOnly = process.env.NEXT_PUBLIC_DASHBOARD_PREVIEW === "1";

/** Free chart checks a day. PLACEHOLDER: confirm both limits with Junaid. */
export const checksPerDay = { free: 1, prime: 10 };

/** Shown on the Prime screen, for example "$15 a month". PLACEHOLDER: Junaid has not set it yet. */
export const primePrice: string | null = null;
