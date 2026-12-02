/**
 * Keys that more than one hook file needs. They live here so the hooks can
 * invalidate each other's queries without importing each other in a cycle.
 */
export const RECURRING_EXPENSES_QUERY_KEY = ["recurring-expenses"] as const
