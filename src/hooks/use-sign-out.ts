"use client"

import { useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { useCallback } from "react"
import { authClient } from "@/lib/auth-client"
import { LOGIN_PATH } from "@/lib/auth-redirect"

/**
 * Ends the session, drops every cached response so the next user on this browser never
 * sees this one's data, and goes to login. The cache is cleared even if the call fails.
 */
export function useSignOut() {
	const queryClient = useQueryClient()
	const router = useRouter()

	return useCallback(async () => {
		try {
			await authClient.signOut()
		} finally {
			queryClient.clear()
			router.replace(LOGIN_PATH)
			// The server layouts must forget the user as well
			router.refresh()
		}
	}, [queryClient, router])
}
