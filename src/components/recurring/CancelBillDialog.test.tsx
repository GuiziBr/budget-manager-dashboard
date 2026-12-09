// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError, api } from "@/lib/api"
import { type BillLookups, billRow } from "@/lib/recurring-rows"
import { createQueryWrapper } from "@/test/query-wrapper"
import { CancelBillDialog } from "./CancelBillDialog"

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
vi.mock("sonner", () => ({ toast }))

const NOW = new Date("2026-11-15T12:00:00Z")

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] })
	vi.setSystemTime(NOW)
	// Radix Select reads these, which jsdom doesn't implement
	Element.prototype.hasPointerCapture = () => false
	Element.prototype.scrollIntoView = () => undefined
})
afterEach(() => {
	vi.useRealTimers()
	vi.restoreAllMocks()
	vi.clearAllMocks()
})

const lookups: BillLookups = {
	categories: new Map([["c1", "Entertainment"]]),
	paymentTypes: new Map([["p1", "Credit card"]]),
	banks: new Map(),
	stores: new Map()
}
const netflix = (cancelledAt: string | null = null) =>
	billRow(
		{
			id: "b1",
			categoryId: "c1",
			paymentTypeId: "p1",
			bankId: null,
			storeId: null,
			description: "Netflix",
			amount: 15,
			startedAt: "2026-01-01",
			cancelledAt,
			monthsAlreadyPaid: 0
		} as never,
		lookups,
		NOW
	)

function setup({
	cancelledAt = null,
	periods = []
}: {
	cancelledAt?: string | null
	periods?: unknown[]
} = {}) {
	vi.spyOn(api, "get").mockResolvedValue(periods)
	const patch = vi.spyOn(api, "patch").mockResolvedValue({})
	const onClose = vi.fn()
	const { wrapper, queryClient } = createQueryWrapper()
	const invalidate = vi.spyOn(queryClient, "invalidateQueries")
	render(
		<CancelBillDialog open onClose={onClose} row={netflix(cancelledAt)} />,
		{ wrapper }
	)
	return { patch, onClose, invalidate }
}

const select = () => screen.getByRole("combobox")
const confirm = () =>
	userEvent.click(screen.getByRole("button", { name: "Cancel bill" }))
const pick = async (name: string) => {
	await userEvent.click(select())
	await userEvent.click(await screen.findByRole("option", { name }))
}

describe("CancelBillDialog", () => {
	it("asks for the last month, starting on the current month", () => {
		setup()
		expect(screen.getByText("Cancel Netflix?")).toBeInTheDocument()
		expect(select()).toHaveTextContent("November 2026")
		expect(
			screen.getByText(/won't be added to any month after November 2026/)
		).toBeVisible()
	})

	it("starts an ending bill on its current last month", () => {
		setup({ cancelledAt: "2026-12-01" })
		expect(screen.getByText("Change end month of Netflix?")).toBeInTheDocument()
		expect(select()).toHaveTextContent("December 2026")
	})

	it("lists and selects a last month beyond the next 12 months", async () => {
		setup({ cancelledAt: "2028-12-01" })
		expect(select()).toHaveTextContent("December 2028")
		await userEvent.click(select())
		expect(
			await screen.findByRole("option", { name: "December 2028" })
		).toBeInTheDocument()
	})

	it("cancels for the current month and says so", async () => {
		const { patch, onClose } = setup()
		await confirm()
		await waitFor(() =>
			expect(patch).toHaveBeenCalledWith("recurring-expenses/b1", {
				cancelledAt: "2026-11-01"
			})
		)
		expect(toast.success).toHaveBeenCalledWith("Netflix cancelled")
		expect(onClose).toHaveBeenCalled()
	})

	it("sends the first day of a later month and names it", async () => {
		const { patch } = setup()
		await pick("January 2027")
		await confirm()
		await waitFor(() =>
			expect(patch).toHaveBeenCalledWith("recurring-expenses/b1", {
				cancelledAt: "2027-01-01"
			})
		)
		expect(toast.success).toHaveBeenCalledWith(
			"Netflix will end after January 2027"
		)
	})

	it("warns that months already open keep their row", async () => {
		setup({ periods: [{ id: "p", year: 2026, month: 12 }] })
		expect(
			await screen.findByText(
				"December 2026 is already open, so it keeps its row."
			)
		).toBeVisible()
		await pick("December 2026")
		await waitFor(() =>
			expect(screen.queryByText(/is already open/)).not.toBeInTheDocument()
		)
	})

	it("keeps the bill without a request", async () => {
		const { patch, onClose } = setup()
		await userEvent.click(screen.getByRole("button", { name: "Keep bill" }))
		expect(onClose).toHaveBeenCalled()
		expect(patch).not.toHaveBeenCalled()
	})

	it("closes and refreshes when the bill no longer exists", async () => {
		const { patch, onClose, invalidate } = setup()
		patch.mockRejectedValue(new ApiError("Not found", 404))
		await confirm()
		await waitFor(() => expect(onClose).toHaveBeenCalled())
		expect(toast.error).toHaveBeenCalledWith(
			"This recurring bill no longer exists."
		)
		expect(invalidate).toHaveBeenCalled()
	})

	it("still closes when refreshing the list fails after a 404", async () => {
		const { patch, onClose, invalidate } = setup()
		patch.mockRejectedValue(new ApiError("Not found", 404))
		invalidate.mockRejectedValue(new Error("offline"))
		await confirm()
		await waitFor(() => expect(onClose).toHaveBeenCalled())
	})

	it("ignores Escape while the request is pending", async () => {
		const { patch, onClose } = setup()
		patch.mockReturnValue(new Promise(() => undefined))
		await confirm()
		await waitFor(() => expect(patch).toHaveBeenCalled())
		await userEvent.keyboard("{Escape}")
		expect(onClose).not.toHaveBeenCalled()
	})

	it("stays open with the choice kept on any other failure", async () => {
		const { patch, onClose } = setup()
		patch.mockRejectedValue(new ApiError("boom", 500))
		await pick("January 2027")
		await confirm()
		await waitFor(() =>
			expect(toast.error).toHaveBeenCalledWith(
				"Couldn't cancel the bill. Try again."
			)
		)
		expect(onClose).not.toHaveBeenCalled()
		expect(select()).toHaveTextContent("January 2027")
	})

	it("rebuilds the months when the month rolled over during a refused request", async () => {
		const { patch } = setup()
		patch.mockImplementation(async () => {
			vi.setSystemTime(new Date("2026-12-01T00:00:01Z"))
			throw new ApiError("date", 400)
		})
		await confirm()
		await waitFor(() => expect(toast.error).toHaveBeenCalled())
		await waitFor(() => expect(select()).toHaveTextContent("December 2026"))
		await userEvent.click(select())
		expect(
			screen.queryByRole("option", { name: "November 2026" })
		).not.toBeInTheDocument()
	})

	it("drops an expired end month and resets to the current month after a rollover", async () => {
		const { patch } = setup({ cancelledAt: "2026-11-01" })
		expect(select()).toHaveTextContent("November 2026")
		patch.mockImplementation(async () => {
			vi.setSystemTime(new Date("2026-12-01T00:00:01Z"))
			throw new ApiError("date", 400)
		})
		await confirm()
		await waitFor(() => expect(select()).toHaveTextContent("December 2026"))
		await userEvent.click(select())
		expect(
			screen.queryByRole("option", { name: "November 2026" })
		).not.toBeInTheDocument()
	})
})
