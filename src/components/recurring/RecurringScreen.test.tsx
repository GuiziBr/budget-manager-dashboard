// @vitest-environment jsdom
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError, api } from "@/lib/api"
import { createQueryWrapper } from "@/test/query-wrapper"
import { RecurringScreen } from "./RecurringScreen"

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
vi.mock("sonner", () => ({ toast }))

const NOW = new Date("2026-11-15T12:00:00Z")

beforeEach(() => {
	window.localStorage.clear()
	vi.useFakeTimers({ toFake: ["Date"] })
	vi.setSystemTime(NOW)
})
afterEach(() => {
	vi.useRealTimers()
	vi.restoreAllMocks()
})

const lookup = (id: string, name: string) => ({ id, name })
const bill = (over: Record<string, unknown>) => ({
	id: "b",
	categoryId: "c1",
	paymentTypeId: "p1",
	bankId: null,
	storeId: null,
	description: "Bill",
	amount: 10,
	startedAt: "2026-01-01",
	cancelledAt: null,
	monthsAlreadyPaid: 0,
	...over
})

const lists: Record<string, unknown[]> = {
	categories: [lookup("c1", "Housing")],
	"payment-types": [lookup("p1", "Credit card")],
	banks: [lookup("k1", "Nubank")],
	stores: [lookup("s1", "Landlord")]
}

function mockApi(bills: unknown[] | Error) {
	vi.spyOn(api, "get").mockImplementation(((endpoint: string) => {
		if (endpoint === "recurring-expenses")
			return bills instanceof Error
				? Promise.reject(bills)
				: Promise.resolve(bills)
		return Promise.resolve(lists[endpoint] ?? [])
	}) as never)
}

const setup = () => {
	const { wrapper } = createQueryWrapper()
	render(<RecurringScreen />, { wrapper })
}

describe("RecurringScreen", () => {
	it("shows a loading status first", () => {
		mockApi([])
		setup()
		expect(screen.getByRole("status")).toBeInTheDocument()
	})

	it("shows the empty state", async () => {
		mockApi([])
		setup()
		expect(
			await screen.findByText(/No recurring bills yet/)
		).toBeInTheDocument()
		const add = screen.getAllByRole("link", { name: "Add recurring bill" })
		expect(add).toHaveLength(1)
		expect(add[0]).toHaveAttribute("href", "/month?add=recurring")
	})

	it("shows an error with a retry", async () => {
		mockApi(new ApiError("boom", 500))
		setup()
		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Couldn't load the recurring bills"
		)
		expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument()
	})

	it("lists active bills with months running, details and the ending badge", async () => {
		mockApi([
			bill({ id: "1", description: "Rent", bankId: "k1", amount: 1500 }),
			bill({ id: "2", description: "Netflix", cancelledAt: "2026-12-01" })
		])
		setup()
		const list = await screen.findByRole("list", { name: "Active" })
		const [netflix, rent] = within(list).getAllByRole("listitem")
		expect(rent).toHaveTextContent("Rent")
		expect(rent).toHaveTextContent("Housing · Credit card · Nubank")
		expect(rent).toHaveTextContent("Month 11 · since Jan 2026")
		expect(rent).toHaveTextContent("$1,500.00")
		expect(netflix).toHaveTextContent("Ends December")
	})

	it("has an Add button in the header that opens the Month form on Recurring", async () => {
		mockApi([bill({ id: "1", description: "Rent" })])
		setup()
		await screen.findByRole("list", { name: "Active" })
		expect(
			screen.getByRole("link", { name: "Add recurring bill" })
		).toHaveAttribute("href", "/month?add=recurring")
	})

	it("shows (deleted) for a lookup that is gone", async () => {
		mockApi([bill({ description: "Gym", categoryId: "gone" })])
		setup()
		const list = await screen.findByRole("list", { name: "Active" })
		expect(list).toHaveTextContent("(deleted) · Credit card")
	})

	it("keeps cancelled bills in a collapsed section with the count stopped", async () => {
		mockApi([
			bill({ id: "1", description: "Rent" }),
			bill({ id: "2", description: "Old gym", cancelledAt: "2026-09-01" })
		])
		setup()
		await screen.findByRole("list", { name: "Active" })
		const toggle = screen.getByRole("button", { name: /Cancelled/ })
		expect(toggle).toHaveAttribute("aria-expanded", "false")
		await userEvent.click(toggle)
		expect(toggle).toHaveAttribute("aria-expanded", "true")
		const item = within(
			await screen.findByRole("list", { name: "Cancelled" })
		).getByRole("listitem")
		expect(item).toHaveTextContent("Cancelled Sep 2026")
		expect(item).toHaveTextContent("Month 9 · since Jan 2026")
	})

	it("collapses the active section and remembers it", async () => {
		mockApi([bill({ description: "Rent" })])
		setup()
		await screen.findByRole("list", { name: "Active" })
		const toggle = screen.getByRole("button", { name: /Active/ })
		expect(toggle).toHaveAttribute("aria-expanded", "true")
		await userEvent.click(toggle)
		expect(toggle).toHaveAttribute("aria-expanded", "false")
		expect(window.localStorage.getItem("recurring.active.collapsed")).toBe(
			"true"
		)
		expect(toggle).toHaveTextContent("1 bill")
		await userEvent.click(toggle)
		expect(toggle).not.toHaveTextContent("1 bill")
	})

	it("counts the bills of a collapsed section, and only then", async () => {
		mockApi([
			bill({ id: "1", description: "Rent" }),
			bill({ id: "2", description: "A" }),
			bill({ id: "3", description: "Old", cancelledAt: "2026-09-01" })
		])
		setup()
		const active = await screen.findByRole("button", { name: /Active/ })
		const cancelled = screen.getByRole("button", { name: /Cancelled/ })
		expect(active).not.toHaveTextContent("bills")
		expect(cancelled).toHaveTextContent("1 bill")
		await userEvent.click(active)
		expect(active).toHaveTextContent("2 bills")
	})

	it("recomputes the rows when the calendar month changes", async () => {
		mockApi([bill({ description: "Netflix", cancelledAt: "2026-11-01" })])
		const { wrapper } = createQueryWrapper()
		const { rerender } = render(<RecurringScreen />, { wrapper })
		const active = await screen.findByRole("list", { name: "Active" })
		expect(active).toHaveTextContent("Ends November")

		vi.setSystemTime(new Date("2026-12-02T12:00:00Z"))
		rerender(<RecurringScreen />)

		expect(screen.queryByRole("list", { name: "Active" })).toBeNull()
		expect(
			screen.getByRole("button", { name: /Cancelled/ })
		).toBeInTheDocument()
	})

	it("lets a long unbroken description wrap inside its column", async () => {
		const long = "A".repeat(80)
		mockApi([bill({ description: long })])
		setup()
		expect(await screen.findByText(long)).toHaveClass("break-words")
	})

	it("hides the cancelled section when there are none", async () => {
		mockApi([bill({ description: "Rent" })])
		setup()
		await screen.findByRole("list", { name: "Active" })
		expect(screen.queryByRole("button", { name: /Cancelled/ })).toBeNull()
	})

	it("offers the row menu entries per status", async () => {
		mockApi([
			bill({ id: "1", description: "Rent" }),
			bill({ id: "2", description: "Netflix", cancelledAt: "2026-12-01" })
		])
		setup()
		await userEvent.click(
			await screen.findByRole("button", { name: "Actions for Rent" })
		)
		expect(
			screen.getByRole("menuitem", { name: "Cancel bill" })
		).toBeInTheDocument()
		await userEvent.keyboard("{Escape}")
		await userEvent.click(
			screen.getByRole("button", { name: "Actions for Netflix" })
		)
		expect(
			screen.getByRole("menuitem", { name: "Change end month" })
		).toBeInTheDocument()
	})

	it("omits Cancel for a cancelled bill", async () => {
		window.localStorage.setItem("recurring.cancelled.collapsed", "false")
		mockApi([bill({ description: "Old", cancelledAt: "2026-09-01" })])
		setup()
		// With no active bills the cancelled section is the only one
		await userEvent.click(
			await screen.findByRole("button", { name: "Actions for Old" })
		)
		expect(
			screen.queryByRole("menuitem", { name: /Cancel bill|Change end/ })
		).toBeNull()
		expect(screen.getByRole("menuitem", { name: "Delete" })).toBeInTheDocument()
	})

	it("shows an upcoming bill's start month", async () => {
		mockApi([bill({ description: "Future", startedAt: "2027-02-01" })])
		setup()
		expect(await screen.findByRole("listitem")).toHaveTextContent(
			"Starts Feb 2027"
		)
	})

	describe("cancel dialog", () => {
		it("opens the cancel dialog from the row menu and hands the focus back", async () => {
			mockApi([bill({ id: "r", description: "Rent" })])
			setup()
			const trigger = await screen.findByRole("button", {
				name: "Actions for Rent"
			})
			await userEvent.click(trigger)
			await userEvent.click(
				screen.getByRole("menuitem", { name: "Cancel bill" })
			)
			expect(await screen.findByText("Cancel Rent?")).toBeInTheDocument()
			await userEvent.click(screen.getByRole("button", { name: "Keep bill" }))
			await waitFor(() => expect(screen.queryByText("Cancel Rent?")).toBeNull())
			expect(trigger).toHaveFocus()
		})
	})

	describe("reactivate", () => {
		const openMenu = async (name: string) => {
			const trigger = await screen.findByRole("button", {
				name: `Actions for ${name}`
			})
			await userEvent.click(trigger)
			return trigger
		}
		const reactivateItem = () =>
			screen.queryByRole("menuitem", { name: "Reactivate" })

		it("is offered on ending and cancelled bills, not on active ones", async () => {
			window.localStorage.setItem("recurring.cancelled.collapsed", "false")
			mockApi([
				bill({ id: "1", description: "Rent" }),
				bill({ id: "2", description: "Netflix", cancelledAt: "2026-12-01" }),
				bill({ id: "3", description: "Old", cancelledAt: "2026-09-01" })
			])
			setup()
			await openMenu("Rent")
			expect(reactivateItem()).toBeNull()
			await userEvent.keyboard("{Escape}")
			await openMenu("Netflix")
			expect(reactivateItem()).toBeInTheDocument()
			await userEvent.keyboard("{Escape}")
			await openMenu("Old")
			expect(reactivateItem()).toBeInTheDocument()
		})

		it("is not offered when a lookup of the bill was deleted", async () => {
			mockApi([
				bill({
					id: "1",
					description: "Netflix",
					cancelledAt: "2026-12-01",
					storeId: "gone"
				})
			])
			setup()
			await openMenu("Netflix")
			expect(reactivateItem()).toBeNull()
		})

		it("confirms, sends cancelledAt null and hands the focus back", async () => {
			mockApi([
				bill({ id: "n", description: "Netflix", cancelledAt: "2026-12-01" })
			])
			const patch = vi.spyOn(api, "patch").mockResolvedValue({})
			setup()
			const trigger = await openMenu("Netflix")
			await userEvent.click(
				screen.getByRole("menuitem", { name: "Reactivate" })
			)
			expect(await screen.findByText("Reactivate Netflix?")).toBeInTheDocument()
			await userEvent.click(screen.getByRole("button", { name: "Reactivate" }))
			await waitFor(() =>
				expect(patch).toHaveBeenCalledWith("recurring-expenses/n", {
					cancelledAt: null
				})
			)
			expect(toast.success).toHaveBeenCalledWith("Netflix reactivated")
			await waitFor(() =>
				expect(screen.queryByText("Reactivate Netflix?")).toBeNull()
			)
			expect(trigger).toHaveFocus()
		})

		it("sends nothing when kept as is", async () => {
			mockApi([
				bill({ id: "n", description: "Netflix", cancelledAt: "2026-12-01" })
			])
			const patch = vi.spyOn(api, "patch").mockResolvedValue({})
			setup()
			await openMenu("Netflix")
			await userEvent.click(
				screen.getByRole("menuitem", { name: "Reactivate" })
			)
			await userEvent.click(
				await screen.findByRole("button", { name: "Keep as is" })
			)
			await waitFor(() =>
				expect(screen.queryByText("Reactivate Netflix?")).toBeNull()
			)
			expect(patch).not.toHaveBeenCalled()
		})
	})

	describe("delete dialog", () => {
		const openDelete = async (name: string) => {
			const trigger = await screen.findByRole("button", {
				name: `Actions for ${name}`
			})
			await userEvent.click(trigger)
			await userEvent.click(screen.getByRole("menuitem", { name: "Delete" }))
			return trigger
		}
		const confirm = () =>
			userEvent.click(
				within(screen.getByRole("dialog")).getByRole("button", {
					name: "Delete"
				})
			)

		it("deletes the bill, toasts and hands the focus to the list", async () => {
			mockApi([
				bill({ id: "1", description: "Rent" }),
				bill({ id: "2", description: "Netflix" })
			])
			const del = vi.spyOn(api, "delete").mockResolvedValue(undefined)
			setup()
			await openDelete("Rent")
			expect(
				await screen.findByText(/delete the recurring bill Rent\?/)
			).toBeInTheDocument()
			mockApi([bill({ id: "2", description: "Netflix" })])
			await confirm()
			await waitFor(() =>
				expect(
					screen.queryByRole("button", { name: "Actions for Rent" })
				).toBeNull()
			)
			expect(del).toHaveBeenCalledTimes(1)
			expect(del).toHaveBeenCalledWith("recurring-expenses/1")
			expect(toast.success).toHaveBeenCalledWith("Rent deleted")
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
			await waitFor(() =>
				expect(document.activeElement?.getAttribute("tabindex")).toBe("-1")
			)
		})

		it("counts a 404 as deleted without an error", async () => {
			mockApi([bill({ id: "1", description: "Rent" })])
			vi.spyOn(api, "delete").mockRejectedValue(new ApiError("gone", 404))
			setup()
			await openDelete("Rent")
			await confirm()
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
			expect(toast.error).not.toHaveBeenCalled()
			expect(toast.success).not.toHaveBeenCalled()
		})

		it("keeps the row and shows the generic toast on another failure", async () => {
			mockApi([bill({ id: "1", description: "Rent" })])
			vi.spyOn(api, "delete").mockRejectedValue(new ApiError("boom", 500))
			setup()
			const trigger = await openDelete("Rent")
			await confirm()
			await waitFor(() =>
				expect(toast.error).toHaveBeenCalledWith(
					"Couldn't delete the recurring bill. Try again."
				)
			)
			await waitFor(() => expect(trigger).toHaveFocus())
			expect(trigger).toBeInTheDocument()
		})

		it("hands the focus to the list when a refresh removes the bill", async () => {
			mockApi([
				bill({ id: "1", description: "Rent" }),
				bill({ id: "2", description: "Netflix" })
			])
			const { wrapper, queryClient } = createQueryWrapper()
			render(<RecurringScreen />, { wrapper })
			await openDelete("Rent")
			await screen.findByRole("dialog")
			mockApi([bill({ id: "2", description: "Netflix" })])
			await queryClient.invalidateQueries({ queryKey: ["recurring-expenses"] })
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
			await waitFor(() =>
				expect(document.activeElement?.getAttribute("tabindex")).toBe("-1")
			)
		})

		it("ignores a late answer from a closed dialog once another is open", async () => {
			mockApi([
				bill({ id: "1", description: "Rent" }),
				bill({ id: "2", description: "Netflix" })
			])
			let resolveDelete: () => void = () => {}
			const del = vi.spyOn(api, "delete").mockReturnValueOnce(
				new Promise<void>((resolve) => {
					resolveDelete = resolve
				})
			)
			const { wrapper, queryClient } = createQueryWrapper()
			render(<RecurringScreen />, { wrapper })
			await openDelete("Rent")
			await confirm()
			// Rent leaves the list while its delete is pending, which closes its dialog
			mockApi([bill({ id: "2", description: "Netflix" })])
			await queryClient.invalidateQueries({ queryKey: ["recurring-expenses"] })
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())

			await openDelete("Netflix")
			expect(await screen.findByRole("dialog")).toBeInTheDocument()
			resolveDelete()
			await new Promise((resolve) => setTimeout(resolve, 50))

			// Netflix's dialog stays open, idle, and nothing was sent for it
			const dialog = screen.getByRole("dialog")
			expect(
				within(dialog).getByRole("button", { name: "Delete" })
			).toBeEnabled()
			expect(del).toHaveBeenCalledTimes(1)
		})

		it("sends nothing when cancelled, and works on a cancelled bill", async () => {
			mockApi([
				bill({ id: "1", description: "Netflix", cancelledAt: "2026-10-01" })
			])
			const del = vi.spyOn(api, "delete").mockResolvedValue(undefined)
			setup()
			await userEvent.click(
				await screen.findByRole("button", { name: /Cancelled/ })
			)
			const trigger = await openDelete("Netflix")
			await userEvent.click(screen.getByRole("button", { name: "Cancel" }))
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
			expect(del).not.toHaveBeenCalled()
			await waitFor(() => expect(trigger).toHaveFocus())
		})
	})

	describe("edit panel", () => {
		const openEdit = async (name: string) => {
			await userEvent.click(
				await screen.findByRole("button", { name: `Actions for ${name}` })
			)
			await userEvent.click(screen.getByRole("menuitem", { name: "Edit" }))
		}

		it("opens from the row menu and hands the focus back on close", async () => {
			mockApi([bill({ id: "1", description: "Rent" })])
			setup()
			await openEdit("Rent")
			expect(await screen.findByText("Edit Rent")).toBeInTheDocument()
			await userEvent.click(screen.getByRole("button", { name: "Cancel" }))
			await waitFor(() => expect(screen.queryByText("Edit Rent")).toBeNull())
			expect(
				screen.getByRole("button", { name: "Actions for Rent" })
			).toHaveFocus()
		})

		it("ignores a late 404 from a closed session once another bill is open", async () => {
			mockApi([
				bill({ id: "1", description: "Rent" }),
				bill({ id: "2", description: "Gym" })
			])
			let rejectPatch: (error: Error) => void = () => undefined
			vi.spyOn(api, "patch").mockReturnValue(
				new Promise((_, reject) => {
					rejectPatch = reject
				}) as never
			)
			const { wrapper, queryClient } = createQueryWrapper()
			render(<RecurringScreen />, { wrapper })
			await openEdit("Rent")
			await userEvent.type(
				await screen.findByRole("textbox", { name: /Description/ }),
				"2"
			)
			await userEvent.click(screen.getByRole("button", { name: "Save" }))
			// Rent leaves the list while its save is pending, which closes its panel
			mockApi([bill({ id: "2", description: "Gym" })])
			await queryClient.invalidateQueries({ queryKey: ["recurring-expenses"] })
			await waitFor(() => expect(screen.queryByText("Edit Rent")).toBeNull())

			await openEdit("Gym")
			expect(await screen.findByText("Edit Gym")).toBeInTheDocument()
			rejectPatch(new ApiError("gone", 404))
			await waitFor(() => expect(api.patch).toHaveBeenCalled())
			await new Promise((resolve) => setTimeout(resolve, 50))

			expect(screen.getByText("Edit Gym")).toBeInTheDocument()
		})

		it("closes when its bill leaves the list", async () => {
			mockApi([bill({ id: "1", description: "Rent" })])
			const { wrapper, queryClient } = createQueryWrapper()
			render(<RecurringScreen />, { wrapper })
			await openEdit("Rent")
			await screen.findByText("Edit Rent")
			mockApi([bill({ id: "2", description: "Netflix" })])
			await queryClient.invalidateQueries({ queryKey: ["recurring-expenses"] })
			await waitFor(() => expect(screen.queryByText("Edit Rent")).toBeNull())
		})
	})
})
