"use client"

import { createContext, useContext, useMemo } from "react"
import type { SessionUser } from "@/types"

interface CurrentUser {
	user: SessionUser
	isAdmin: boolean
}

const SessionContext = createContext<CurrentUser | undefined>(undefined)

/** Holds the user the server resolved for this request, so the role is known on first paint. */
export function SessionProvider({
	user,
	children
}: {
	user: SessionUser
	children: React.ReactNode
}) {
	const value = useMemo(
		() => ({ user, isAdmin: user.role === "admin" }),
		[user]
	)

	return (
		<SessionContext.Provider value={value}>{children}</SessionContext.Provider>
	)
}

export function useCurrentUser(): CurrentUser {
	const context = useContext(SessionContext)
	if (!context) {
		throw new Error("useCurrentUser must be used inside <SessionProvider>")
	}
	return context
}
