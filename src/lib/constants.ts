/** Browser calls go through the Next.js rewrite to the API, so the session cookie stays first-party. */
export const API_BASE_URL = "/api/backend"

/** Lookup lists (categories, payment types, banks, stores) rarely change, so keep them fresh for 10 minutes. */
export const LOOKUP_STALE_TIME_MS = 10 * 60 * 1000
