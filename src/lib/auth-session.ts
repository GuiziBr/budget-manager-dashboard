import { ApiError } from "./api"
import type { AuthClientError } from "./auth-errors"

/** The fields of a Better Auth session the sessions screen uses. */
export interface ActiveSession {
	id: string
	token: string
	createdAt: Date | string
	userAgent?: string | null
	ipAddress?: string | null
}

/**
 * Better Auth's client returns `{ data, error }` instead of throwing. Turn the error into an
 * `ApiError` so a `401` reaches the global session-expiry handler like any other request.
 */
export function unwrapAuth<T>(result: {
	data: T | null
	error: AuthClientError | null
}): T {
	if (result.error || result.data === null) {
		throw toApiError(result.error)
	}
	return result.data
}

export function toApiError(
	error: AuthClientError | null | undefined
): ApiError {
	return new ApiError(error?.message ?? "", error?.status ?? 500, error?.code)
}

/** Better Auth can answer 200 with `{ status: false }` when the session is still there. */
export function requireRevoked<T extends { status?: boolean }>(result: T): T {
	if (result.status === false) {
		throw new ApiError("Session was not revoked", 500)
	}
	return result
}

/** A short device label from a user agent string, e.g. "Chrome on macOS". */
export function describeDevice(userAgent: string | null | undefined): string {
	if (!userAgent) return ""

	const browser = /Edg\//.test(userAgent)
		? "Edge"
		: /OPR\/|Opera/.test(userAgent)
			? "Opera"
			: /Firefox\//.test(userAgent)
				? "Firefox"
				: /Chrome\//.test(userAgent)
					? "Chrome"
					: /Safari\//.test(userAgent)
						? "Safari"
						: ""
	const system = /iPhone|iPad|iOS/.test(userAgent)
		? "iOS"
		: /Android/.test(userAgent)
			? "Android"
			: /Mac OS X|Macintosh/.test(userAgent)
				? "macOS"
				: /Windows/.test(userAgent)
					? "Windows"
					: /Linux/.test(userAgent)
						? "Linux"
						: ""

	if (browser && system) return `${browser} on ${system}`
	return browser || system
}

/** Current session first, then the most recently signed in. */
export function sortSessions(
	sessions: readonly ActiveSession[],
	currentId: string | undefined
): ActiveSession[] {
	return [...sessions].sort((a, b) => {
		if (a.id === currentId) return -1
		if (b.id === currentId) return 1
		return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
	})
}
