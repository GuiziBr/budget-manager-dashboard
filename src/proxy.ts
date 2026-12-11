import { type NextRequest, NextResponse } from "next/server"
import { hasSessionCookie, loginHref } from "@/lib/auth-redirect"

/** Request header that tells server layouts which page is being rendered. */
export const PATHNAME_HEADER = "x-pathname"

/**
 * Optimistic check only: no session cookie means no point rendering the page, so go to
 * login. A cookie that is present may still be expired or revoked; the layout checks it
 * with the API and the API enforces it on every call.
 */
export function proxy(request: NextRequest) {
	const { pathname, search } = request.nextUrl
	const path = `${pathname}${search}`

	if (!hasSessionCookie((name) => request.cookies.has(name))) {
		return NextResponse.redirect(new URL(loginHref(path), request.url))
	}

	const headers = new Headers(request.headers)
	headers.set(PATHNAME_HEADER, path)
	return NextResponse.next({ request: { headers } })
}

export const config = {
	// Not the API rewrites, Next internals, files with an extension, or the login page
	matcher: ["/((?!api/|_next/|login$|login/|.*\\..*).*)"]
}
