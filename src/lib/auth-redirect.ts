import { DEFAULT_PATH } from "./navigation"

export const LOGIN_PATH = "/login"

/** Request header the proxy sets so server layouts know which page is being rendered. */
export const PATHNAME_HEADER = "x-pathname"

const SESSION_COOKIE = "better-auth.session_token"
const SECURE_SESSION_COOKIE = `__Secure-${SESSION_COOKIE}`

/** `/login?next=<path>`; the path is only kept when it is a safe, in-app one. */
export function loginHref(next?: string | null): string {
	const safe = next ? safeNextPath(next, "") : ""
	return safe ? `${LOGIN_PATH}?next=${encodeURIComponent(safe)}` : LOGIN_PATH
}

/**
 * Where to go after signing in. Only a same-origin path is accepted, so a crafted
 * `?next=` cannot send the user to another site or loop back to the login page.
 */
export function safeNextPath(
	raw: string | null | undefined,
	fallback: string = DEFAULT_PATH
): string {
	if (!raw?.startsWith("/")) return fallback
	if (raw.startsWith("//") || raw.includes("\\")) return fallback
	// Control characters (tabs, newlines) are stripped by browsers and can hide a host
	// biome-ignore lint/suspicious/noControlCharactersInRegex: rejecting them is the point
	if (/[\u0000-\u001f]/.test(raw)) return fallback
	const path = raw.split(/[?#]/)[0]
	if (path === LOGIN_PATH || path.startsWith(`${LOGIN_PATH}/`)) return fallback
	return raw
}

/** Optimistic check only: the cookie may be expired or revoked, the API decides. */
export function hasSessionCookie(has: (name: string) => boolean): boolean {
	return has(SESSION_COOKIE) || has(SECURE_SESSION_COOKIE)
}
