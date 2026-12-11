"use client"

import {
	MutationCache,
	QueryCache,
	QueryClient,
	QueryClientProvider
} from "@tanstack/react-query"
import { useState } from "react"
import {
	createSessionExpiryHandler,
	shouldRetryQuery
} from "@/lib/session-expiry"

function createQueryClient() {
	// Any 401 means the session is gone, so every screen reacts in this one place
	const onSessionExpired = createSessionExpiryHandler({
		clearCache: () => queryClient.clear(),
		getLocation: () => window.location,
		navigate: (href) => window.location.assign(href)
	})

	const queryClient: QueryClient = new QueryClient({
		queryCache: new QueryCache({ onError: onSessionExpired }),
		mutationCache: new MutationCache({ onError: onSessionExpired }),
		defaultOptions: {
			queries: {
				staleTime: 30_000,
				retry: shouldRetryQuery,
				refetchOnWindowFocus: true
			}
		}
	})

	return queryClient
}

export function QueryProvider({ children }: { children: React.ReactNode }) {
	const [queryClient] = useState(createQueryClient)

	return (
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	)
}
