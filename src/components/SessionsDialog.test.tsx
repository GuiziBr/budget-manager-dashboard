// @vitest-environment jsdom
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { createQueryWrapper } from "@/test/query-wrapper"
import { SessionsDialog } from "./SessionsDialog"

const mocks = vi.hoisted(() => ({
	listSessions: vi.fn(),
	getSession: vi.fn(),
	revokeSession: vi.fn(),
	revokeOtherSessions: vi.fn(),
	toastSuccess: vi.fn(),
	toastError: vi.fn()
}))

vi.mock("@/lib/auth-client", () => ({
	authClient: {
		listSessions: mocks.listSessions,
		getSession: mocks.getSession,
		revokeSession: mocks.revokeSession,
		revokeOtherSessions: mocks.revokeOtherSessions
	}
}))
vi.mock("sonner", () => ({
	toast: { success: mocks.toastSuccess, error: mocks.toastError }
}))

const CHROME =
	"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130.0 Safari/537.36"

const sessions = [
	{
		id: "s-other",
		token: "token-other",
		createdAt: "2026-02-01T10:00:00.000Z",
		userAgent:
			"Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Version/17.0 Mobile Safari/604.1",
		ipAddress: "10.0.0.2"
	},
	{
		id: "s-current",
		token: "token-current",
		createdAt: "2026-01-01T10:00:00.000Z",
		userAgent: CHROME,
		ipAddress: null
	},
	{
		id: "s-unknown",
		token: "token-unknown",
		createdAt: "2026-01-15T10:00:00.000Z",
		userAgent: null
	}
]

beforeEach(() => {
	vi.clearAllMocks()
	mocks.listSessions.mockResolvedValue({ data: sessions, error: null })
	mocks.getSession.mockResolvedValue({
		data: { session: { id: "s-current" } },
		error: null
	})
	mocks.revokeSession.mockResolvedValue({ data: { status: true }, error: null })
	mocks.revokeOtherSessions.mockResolvedValue({
		data: { status: true },
		error: null
	})
})

function setup(open = true) {
	const { wrapper } = createQueryWrapper()
	return render(<SessionsDialog open={open} onOpenChange={vi.fn()} />, {
		wrapper
	})
}

describe("SessionsDialog", () => {
	it("does not load anything while closed", () => {
		setup(false)
		expect(mocks.listSessions).not.toHaveBeenCalled()
	})

	it("lists the devices with the current one first and marked", async () => {
		setup()

		const items = await screen.findAllByRole("listitem")

		expect(items).toHaveLength(3)
		expect(within(items[0]).getByText("Chrome on macOS")).toBeVisible()
		expect(within(items[0]).getByText("This device")).toBeVisible()
		expect(within(items[0]).queryByRole("button")).toBeNull()
		expect(within(items[1]).getByText("Safari on iOS")).toBeVisible()
		expect(within(items[2]).getByText("Unknown device")).toBeVisible()
	})

	it("never shows a session token", async () => {
		setup()
		await screen.findAllByRole("listitem")

		expect(document.body.textContent).not.toContain("token-")
	})

	it("signs out one other device by its token", async () => {
		const user = userEvent.setup()
		setup()
		const items = await screen.findAllByRole("listitem")

		await user.click(within(items[1]).getByRole("button", { name: "Sign out" }))

		await waitFor(() =>
			expect(mocks.revokeSession).toHaveBeenCalledWith({ token: "token-other" })
		)
		await waitFor(() =>
			expect(mocks.toastSuccess).toHaveBeenCalledWith("Device signed out.")
		)
	})

	it("signs out all other devices", async () => {
		const user = userEvent.setup()
		setup()
		await screen.findAllByRole("listitem")

		await user.click(
			screen.getByRole("button", { name: "Sign out other devices" })
		)

		await waitFor(() =>
			expect(mocks.revokeOtherSessions).toHaveBeenCalledOnce()
		)
		await waitFor(() =>
			expect(mocks.toastSuccess).toHaveBeenCalledWith(
				"Other devices signed out."
			)
		)
	})

	it("says so when a revoke fails", async () => {
		mocks.revokeSession.mockResolvedValue({
			data: null,
			error: { status: 500 }
		})
		const user = userEvent.setup()
		setup()
		const items = await screen.findAllByRole("listitem")

		await user.click(within(items[1]).getByRole("button", { name: "Sign out" }))

		await waitFor(() =>
			expect(mocks.toastError).toHaveBeenCalledWith(
				"Couldn't sign out that device. Try again."
			)
		)
	})

	it("says so when signing out the others fails", async () => {
		mocks.revokeOtherSessions.mockResolvedValue({
			data: null,
			error: { status: 500 }
		})
		const user = userEvent.setup()
		setup()
		await screen.findAllByRole("listitem")

		await user.click(
			screen.getByRole("button", { name: "Sign out other devices" })
		)

		await waitFor(() => expect(mocks.toastError).toHaveBeenCalled())
	})

	it("offers a retry when the list cannot be loaded", async () => {
		mocks.listSessions.mockResolvedValueOnce({
			data: null,
			error: { status: 500 }
		})
		const user = userEvent.setup()
		setup()

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Couldn't load your sessions. Try again."
		)

		await user.click(screen.getByRole("button", { name: "Try again" }))

		expect(await screen.findAllByRole("listitem")).toHaveLength(3)
	})

	it("says when there are no sessions and offers no sign-out-others", async () => {
		mocks.listSessions.mockResolvedValue({ data: [], error: null })
		setup()

		expect(await screen.findByText("No active sessions.")).toBeVisible()
		expect(
			screen.queryByRole("button", { name: "Sign out other devices" })
		).toBeNull()
	})

	it("treats a missing current session as none being current", async () => {
		mocks.getSession.mockResolvedValue({ data: null, error: null })
		setup()

		const items = await screen.findAllByRole("listitem")

		expect(screen.queryByText("This device")).toBeNull()
		expect(items).toHaveLength(3)
	})

	it("does not list sessions when the current one cannot be read", async () => {
		mocks.getSession.mockResolvedValue({
			data: null,
			error: { status: 500, message: "boom" }
		})
		setup()

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Couldn't load your sessions. Try again."
		)
		expect(screen.queryByRole("listitem")).toBeNull()
	})

	it("treats status false as a failed revoke", async () => {
		mocks.revokeSession.mockResolvedValue({
			data: { status: false },
			error: null
		})
		const user = userEvent.setup()
		setup()
		const items = await screen.findAllByRole("listitem")

		await user.click(within(items[1]).getByRole("button", { name: "Sign out" }))

		await waitFor(() =>
			expect(mocks.toastError).toHaveBeenCalledWith(
				"Couldn't sign out that device. Try again."
			)
		)
		expect(mocks.toastSuccess).not.toHaveBeenCalled()
	})

	it("treats status false as failing to sign out the others", async () => {
		mocks.revokeOtherSessions.mockResolvedValue({
			data: { status: false },
			error: null
		})
		const user = userEvent.setup()
		setup()
		await screen.findAllByRole("listitem")

		await user.click(
			screen.getByRole("button", { name: "Sign out other devices" })
		)

		await waitFor(() => expect(mocks.toastError).toHaveBeenCalled())
		expect(mocks.toastSuccess).not.toHaveBeenCalled()
	})
})
