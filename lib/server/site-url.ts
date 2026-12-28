import "server-only";

/** The address used in emails and Google sign-in. Never taken from the request, which a caller can make up. */
export const siteUrl = () => (process.env.SITE_URL || "https://www.eliteforexhub.com").replace(/\/+$/, "");
