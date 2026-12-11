import { ApiError } from "./api"
import { LOGIN_PATH, loginHref } from "./auth-redirect"

interface ExpiryDeps {
	/** Drops every cached response so the next user never sees them. */
	clearCache: () => void
	getLocation: () => { pathname: string; search: string }
	navigate: (href: string) => void
}

export const isUnauthorized = (error: unknown): boolean =>
	error instanceof ApiError && error.status === 401

/** Retrying a 401 only delays the redirect to login; other failures keep the default 3 retries. */
export const shouldRetryQuery = (failureCount: number, error: unknown) =>
	!isUnauthorized(error) && failureCount < 3

/**
 * One global reaction to a `401` from the API (spec §6.2): clear cached data and go to
 * the login page, which sends the user back afterwards. Several requests failing at once
 * redirect only once, and nothing happens while already on the login page.
 */
export function createSessionExpiryHandler({
	clearCache,
	getLocation,
	navigate
}: ExpiryDeps) {
	let redirecting = false

	return (error: unknown) => {
		if (redirecting || !isUnauthorized(error)) return

		const { pathname, search } = getLocation()
		if (pathname === LOGIN_PATH || pathname.startsWith(`${LOGIN_PATH}/`)) return

		redirecting = true
		clearCache()
		navigate(loginHref(`${pathname}${search}`))
	}
}
