export type UserRole = "user" | "admin"

/** The signed-in user as the session endpoint returns it (never the session token). */
export interface SessionUser {
	id: string
	name: string
	email: string
	image: string | null
	role: UserRole
}
