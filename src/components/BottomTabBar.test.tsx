// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { ThemeProvider } from "@/providers/theme-provider"
import { createSessionWrapper, REGULAR_USER } from "@/test/session"
import { BottomTabBar } from "./BottomTabBar"

const pathname = vi.hoisted(() => ({ current: "/month" }))
const signOut = vi.hoisted(() => vi.fn())
const toastError = vi.hoisted(() => vi.fn())
vi.mock("sonner", () => ({ toast: { error: toastError, success: vi.fn() } }))
vi.mock("next/navigation", () => ({
	usePathname: () => pathname.current,
	useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() })
}))
vi.mock("@/lib/auth-client", () => ({
	authClient: { signOut }
}))

const setup = (user?: Parameters<typeof createSessionWrapper>[0]) => {
	const { wrapper } = createSessionWrapper(user)
	return render(
		<ThemeProvider>
			<BottomTabBar />
		</ThemeProvider>,
		{ wrapper }
	)
}

beforeEach(() => {
	toastError.mockReset()
	signOut.mockReset().mockResolvedValue({ data: { success: true } })
	pathname.current = "/month"
	window.localStorage.clear()
	document.documentElement.className = "dark"
})

describe("BottomTabBar", () => {
	it("shows a tab per main item and the More tab", () => {
		setup()

		expect(screen.getByRole("navigation", { name: "Primary" })).toBeVisible()
		expect(screen.getByRole("link", { name: "Month" })).toHaveAttribute(
			"aria-current",
			"page"
		)
		expect(screen.getByRole("button", { name: "More" })).toBeVisible()
	})

	it("keeps the Management tab current on a settings section", () => {
		pathname.current = "/management/banks"
		setup()

		expect(screen.getByRole("link", { name: "Management" })).toHaveAttribute(
			"aria-current",
			"page"
		)
	})

	it("does not mark a tab as current on another page", () => {
		pathname.current = "/elsewhere"
		setup()

		expect(screen.getByRole("link", { name: "Month" })).not.toHaveAttribute(
			"aria-current"
		)
	})

	it("opens the More sheet and switches the theme without closing it", async () => {
		const user = userEvent.setup()
		setup()

		await user.click(screen.getByRole("button", { name: "More" }))
		await user.click(
			screen.getByRole("button", { name: "Switch to light theme" })
		)

		expect(screen.getByRole("dialog", { name: "More" })).toBeVisible()
		expect(
			screen.getByRole("button", { name: "Switch to dark theme" })
		).toBeVisible()
	})

	it("hides Management from a regular user", () => {
		setup(REGULAR_USER)

		expect(screen.getByRole("link", { name: "Month" })).toBeVisible()
		expect(screen.getByRole("link", { name: "Recurring" })).toBeVisible()
		expect(screen.queryByRole("link", { name: "Management" })).toBeNull()
	})

	it("offers the account actions in the More sheet", async () => {
		const user = userEvent.setup()
		setup(REGULAR_USER)

		await user.click(screen.getByRole("button", { name: "More" }))

		expect(screen.getByText("Rita Regular")).toBeVisible()
		expect(
			screen.getByRole("button", { name: "Change password" })
		).toBeVisible()
		expect(
			screen.getByRole("button", { name: "Active sessions" })
		).toBeVisible()
		expect(screen.getByRole("button", { name: "Sign out" })).toBeVisible()
	})

	it("opens the change password dialog from the sheet", async () => {
		const user = userEvent.setup()
		setup()

		await user.click(screen.getByRole("button", { name: "More" }))
		await user.click(screen.getByRole("button", { name: "Change password" }))

		expect(
			await screen.findByRole("dialog", { name: "Change password" })
		).toBeVisible()
	})

	it("signs out from the sheet", async () => {
		const user = userEvent.setup()
		setup()

		await user.click(screen.getByRole("button", { name: "More" }))
		await user.click(screen.getByRole("button", { name: "Sign out" }))

		expect(signOut).toHaveBeenCalledOnce()
	})

	it("says so when signing out fails", async () => {
		signOut.mockRejectedValue(new Error("network"))
		const user = userEvent.setup()
		setup()

		await user.click(screen.getByRole("button", { name: "More" }))
		await user.click(screen.getByRole("button", { name: "Sign out" }))

		expect(signOut).toHaveBeenCalledOnce()
		await waitFor(() =>
			expect(toastError).toHaveBeenCalledWith(
				"Something went wrong. Try again."
			)
		)
	})

	it("gives focus back to More when an account dialog closes", async () => {
		const user = userEvent.setup()
		setup()
		const more = screen.getByRole("button", { name: "More" })

		await user.click(more)
		await user.click(screen.getByRole("button", { name: "Change password" }))
		await user.click(await screen.findByRole("button", { name: "Cancel" }))

		await waitFor(() => expect(more).toHaveFocus())
	})
})
