import type { ReactNode } from "react"
import { SessionProvider } from "@/providers/session-provider"
import type { SessionUser } from "@/types"
import { createQueryWrapper } from "./query-wrapper"

export const ADMIN_USER: SessionUser = {
	id: "u-admin",
	name: "Ada Admin",
	email: "ada@example.com",
	image: null,
	role: "admin"
}

export const REGULAR_USER: SessionUser = {
	...ADMIN_USER,
	id: "u-user",
	name: "Rita Regular",
	email: "rita@example.com",
	role: "user"
}

/** A wrapper with a signed-in user and an isolated QueryClient, for components that need both. */
export function createSessionWrapper(user: SessionUser = ADMIN_USER) {
	const { queryClient, wrapper: QueryWrapper } = createQueryWrapper()

	function wrapper({ children }: { children: ReactNode }) {
		return (
			<QueryWrapper>
				<SessionProvider user={user}>{children}</SessionProvider>
			</QueryWrapper>
		)
	}

	return { queryClient, wrapper }
}
