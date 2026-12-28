import "server-only";

export const googleOn = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
export const OAUTH_COOKIE = "ef_oauth";
