"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { authClient } from "@/lib/auth-client"
import {
	type ActiveSession,
	sortSessions,
	unwrapAuth
} from "@/lib/auth-session"

export const AUTH_SESSIONS_QUERY_KEY = ["auth", "sessions"] as const

/**
 * The user's signed-in devices, the current one first. Only runs while `enabled` (the
 * dialog is open). The tokens in the list are for the revoke calls only.
 */
export function useAuthSessions(enabled: boolean) {
	return useQuery({
		queryKey: AUTH_SESSIONS_QUERY_KEY,
		enabled,
		// A security screen: always show the real list
		staleTime: 0,
		queryFn: async () => {
			const [list, current] = await Promise.all([
				authClient.listSessions(),
				authClient.getSession()
			])
			const currentId = current.data?.session.id
			return {
				currentId,
				sessions: sortSessions(unwrapAuth(list) as ActiveSession[], currentId)
			}
		}
	})
}

export function useRevokeSession() {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: async (token: string) =>
			unwrapAuth(await authClient.revokeSession({ token })),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: AUTH_SESSIONS_QUERY_KEY })
	})
}

export function useRevokeOtherSessions() {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: async () => unwrapAuth(await authClient.revokeOtherSessions()),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: AUTH_SESSIONS_QUERY_KEY })
	})
}
