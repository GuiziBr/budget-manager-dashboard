// @vitest-environment jsdom
import { render, renderHook, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import type { SessionUser } from "@/types"
import { SessionProvider, useCurrentUser } from "./session-provider"

const user: SessionUser = {
	id: "u1",
	name: "Dev",
	email: "dev@example.com",
	image: null,
	role: "admin"
}

const wrapperFor =
	(value: SessionUser) =>
	({ children }: { children: React.ReactNode }) => (
		<SessionProvider user={value}>{children}</SessionProvider>
	)

describe("SessionProvider", () => {
	it("renders its children", () => {
		render(
			<SessionProvider user={user}>
				<p>inside</p>
			</SessionProvider>
		)
		expect(screen.getByText("inside")).toBeInTheDocument()
	})

	it("exposes the user and marks an admin", () => {
		const { result } = renderHook(() => useCurrentUser(), {
			wrapper: wrapperFor(user)
		})
		expect(result.current.user).toBe(user)
		expect(result.current.isAdmin).toBe(true)
	})

	it("does not mark a regular user as admin", () => {
		const { result } = renderHook(() => useCurrentUser(), {
			wrapper: wrapperFor({ ...user, role: "user" })
		})
		expect(result.current.isAdmin).toBe(false)
	})

	it("throws outside the provider", () => {
		expect(() => renderHook(() => useCurrentUser())).toThrow(
			"useCurrentUser must be used inside <SessionProvider>"
		)
	})
})
