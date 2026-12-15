// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { ThemeProvider } from "@/providers/theme-provider"
import { createSessionWrapper, REGULAR_USER } from "@/test/session"
import { AppSidebar } from "./AppSidebar"

const pathname = vi.hoisted(() => ({ current: "/month" }))
const signOut = vi.hoisted(() => vi.fn())
vi.mock("next/navigation", () => ({
	usePathname: () => pathname.current,
	useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() })
}))
vi.mock("@/lib/auth-client", () => ({
	authClient: {
		signOut,
		listSessions: vi.fn().mockResolvedValue({ data: [], error: null }),
		getSession: vi.fn().mockResolvedValue({ data: null, error: null })
	}
}))

const setup = (user?: Parameters<typeof createSessionWrapper>[0]) => {
	const { wrapper } = createSessionWrapper(user)
	return render(
		<ThemeProvider>
			<AppSidebar />
		</ThemeProvider>,
		{ wrapper }
	)
}

beforeEach(() => {
	signOut.mockReset().mockResolvedValue({ data: { success: true } })
	pathname.current = "/month"
	window.localStorage.clear()
	document.documentElement.className = "dark"
})

describe("AppSidebar", () => {
	it("shows the app name and the navigation", () => {
		setup()

		expect(screen.getByText("Budget Manager")).toBeInTheDocument()
		expect(screen.getByRole("navigation", { name: "Main" })).toBeVisible()
	})

	it("links to Month and Recurring, and Management is a toggle, not a link", () => {
		setup()

		expect(screen.getByRole("link", { name: "Month" })).toHaveAttribute(
			"href",
			"/month"
		)
		expect(screen.getByRole("link", { name: "Recurring" })).toHaveAttribute(
			"href",
			"/recurring"
		)
		expect(
			screen.queryByRole("link", { name: "Management" })
		).not.toBeInTheDocument()
		expect(screen.getByRole("button", { name: "Management" })).toBeVisible()
	})

	it("marks the current page", () => {
		setup()

		expect(screen.getByRole("link", { name: "Month" })).toHaveAttribute(
			"aria-current",
			"page"
		)
	})

	it("does not mark other pages as current", () => {
		pathname.current = "/elsewhere"
		setup()

		expect(screen.getByRole("link", { name: "Month" })).not.toHaveAttribute(
			"aria-current"
		)
	})

	it("collapses the submenu outside Management", () => {
		setup()

		expect(
			screen.queryByRole("link", { name: "Banks" })
		).not.toBeInTheDocument()
		expect(screen.getByRole("button", { name: "Management" })).toHaveAttribute(
			"aria-expanded",
			"false"
		)
	})

	it("shows or hides the submenu with the Management button", async () => {
		const user = userEvent.setup()
		setup()
		const toggle = screen.getByRole("button", { name: "Management" })

		await user.click(toggle)
		expect(toggle).toHaveAttribute("aria-expanded", "true")
		expect(screen.getByRole("link", { name: "Banks" })).toBeVisible()

		await user.click(toggle)
		expect(toggle).toHaveAttribute("aria-expanded", "false")
		expect(
			screen.queryByRole("link", { name: "Banks" })
		).not.toBeInTheDocument()
	})

	it("shows the submenu on a Management page and marks the section", () => {
		pathname.current = "/management/banks"
		setup()

		expect(screen.getAllByRole("link").map((l) => l.textContent)).toEqual(
			expect.arrayContaining(["Categories", "Payment types", "Banks", "Stores"])
		)
		expect(screen.getByRole("link", { name: "Banks" })).toHaveAttribute(
			"aria-current",
			"page"
		)
		expect(screen.getByRole("link", { name: "Stores" })).not.toHaveAttribute(
			"aria-current"
		)
		expect(screen.queryByText("Appearance")).not.toBeInTheDocument()
	})

	it("opens the submenu when navigating into Management", () => {
		const view = setup()
		pathname.current = "/management/banks"
		view.rerender(
			<ThemeProvider>
				<AppSidebar />
			</ThemeProvider>
		)

		expect(screen.getByRole("link", { name: "Banks" })).toBeVisible()
	})

	it("reopens the submenu when moving between sections after collapsing it", async () => {
		const user = userEvent.setup()
		pathname.current = "/management/categories"
		const view = setup()

		await user.click(screen.getByRole("button", { name: "Management" }))
		expect(
			screen.queryByRole("link", { name: "Banks" })
		).not.toBeInTheDocument()

		pathname.current = "/management/banks"
		view.rerender(
			<ThemeProvider>
				<AppSidebar />
			</ThemeProvider>
		)
		expect(screen.getByRole("link", { name: "Banks" })).toBeVisible()
	})

	it("switches the theme", async () => {
		const user = userEvent.setup()
		setup()

		await user.click(
			screen.getByRole("button", { name: "Switch to light theme" })
		)

		expect(
			screen.getByRole("button", { name: "Switch to dark theme" })
		).toBeVisible()
	})

	it("hides Management from a regular user", () => {
		setup(REGULAR_USER)

		expect(screen.getByRole("link", { name: "Month" })).toBeVisible()
		expect(screen.queryByRole("button", { name: /Management/ })).toBeNull()
	})

	it("shows who is signed in and the account menu", async () => {
		const user = userEvent.setup()
		setup()

		expect(screen.getByText("Ada Admin")).toBeVisible()
		expect(screen.getByText("ada@example.com")).toBeVisible()

		await user.click(screen.getByRole("button", { name: "Account" }))

		expect(
			await screen.findByRole("menuitem", { name: "Change password" })
		).toBeVisible()
		expect(
			screen.getByRole("menuitem", { name: "Active sessions" })
		).toBeVisible()
		expect(screen.getByRole("menuitem", { name: "Sign out" })).toBeVisible()
	})

	it("signs out from the account menu", async () => {
		const user = userEvent.setup()
		setup()

		await user.click(screen.getByRole("button", { name: "Account" }))
		await user.click(await screen.findByRole("menuitem", { name: "Sign out" }))

		expect(signOut).toHaveBeenCalledOnce()
	})

	it("opens the change password dialog from the account menu", async () => {
		const user = userEvent.setup()
		setup()

		await user.click(screen.getByRole("button", { name: "Account" }))
		await user.click(
			await screen.findByRole("menuitem", { name: "Change password" })
		)

		expect(
			await screen.findByRole("dialog", { name: "Change password" })
		).toBeVisible()
	})

	it("opens the sessions dialog from the account menu", async () => {
		const user = userEvent.setup()
		setup()

		await user.click(screen.getByRole("button", { name: "Account" }))
		await user.click(
			await screen.findByRole("menuitem", { name: "Active sessions" })
		)

		expect(
			await screen.findByRole("dialog", { name: "Active sessions" })
		).toBeVisible()
	})

	it("falls back to the email when the user has no name", () => {
		setup({ ...REGULAR_USER, name: "" })

		expect(screen.getByText("rita@example.com")).toBeVisible()
	})

	it("says so when signing out fails", async () => {
		signOut.mockRejectedValue(new Error("network"))
		const user = userEvent.setup()
		setup()

		await user.click(screen.getByRole("button", { name: "Account" }))
		await user.click(await screen.findByRole("menuitem", { name: "Sign out" }))

		expect(signOut).toHaveBeenCalledOnce()
	})

	it("closes an account dialog with Cancel", async () => {
		const user = userEvent.setup()
		setup()

		await user.click(screen.getByRole("button", { name: "Account" }))
		await user.click(
			await screen.findByRole("menuitem", { name: "Change password" })
		)
		await user.click(await screen.findByRole("button", { name: "Cancel" }))

		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
	})

	it("gives focus back to the Account button when a dialog closes", async () => {
		const user = userEvent.setup()
		setup()
		const account = screen.getByRole("button", { name: "Account" })

		await user.click(account)
		await user.click(
			await screen.findByRole("menuitem", { name: "Active sessions" })
		)
		await user.keyboard("{Escape}")

		await waitFor(() => expect(account).toHaveFocus())
	})
})
