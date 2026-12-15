import { cookies } from "next/headers"
import { cache } from "react"
import type { SessionUser } from "@/types"

/** Server-side only: where the API lives. */
const apiUrl = () => process.env.API_URL || "http://localhost:3002"

/**
 * Keeps only the user fields the UI needs. The session token in the same body is never
 * read, so it cannot leak into props, logs or the client bundle.
 */
export function parseSessionUser(body: unknown): SessionUser | null {
	const user = (body as { user?: Record<string, unknown> } | null)?.user
	if (!user || typeof user.id !== "string" || typeof user.email !== "string") {
		return null
	}

	return {
		id: user.id,
		name: typeof user.name === "string" ? user.name : "",
		email: user.email,
		image: typeof user.image === "string" ? user.image : null,
		role: user.role === "admin" ? "admin" : "user"
	}
}

/** Asks the API who the cookie belongs to. Any failure counts as signed out. */
export async function fetchSessionUser(
	cookieHeader: string
): Promise<SessionUser | null> {
	if (!cookieHeader) return null

	try {
		const response = await fetch(`${apiUrl()}/api/auth/get-session`, {
			headers: { cookie: cookieHeader },
			// One user's session must never be served to another
			cache: "no-store"
		})
		if (!response.ok) return null
		return parseSessionUser(await response.json())
	} catch {
		return null
	}
}

/** One session lookup per request, shared by every layout and page that asks. */
export const getServerSession = cache(async () =>
	fetchSessionUser((await cookies()).toString())
)
