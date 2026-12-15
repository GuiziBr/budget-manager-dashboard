"use client"

import { useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { useCallback } from "react"
import { authClient } from "@/lib/auth-client"
import { LOGIN_PATH } from "@/lib/auth-redirect"

/**
 * Ends the session, drops every cached response so the next user on this browser never
 * sees this one's data, and goes to login. If the API does not end the session the cookie
 * is still valid (login would send the user straight back), so nothing is cleared, the
 * user stays where they are, and the failure is thrown for the caller to report.
 */
export function useSignOut() {
	const queryClient = useQueryClient()
	const router = useRouter()

	return useCallback(async () => {
		const { error } = await authClient.signOut()
		if (error) throw error

		queryClient.clear()
		router.replace(LOGIN_PATH)
		// The server layouts must forget the user as well
		router.refresh()
	}, [queryClient, router])
}
