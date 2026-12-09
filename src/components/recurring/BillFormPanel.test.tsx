// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ApiError, api } from "@/lib/api"
import { type BillLookups, billRow } from "@/lib/recurring-rows"
import { createQueryWrapper } from "@/test/query-wrapper"
import { BillFormPanel } from "./BillFormPanel"

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
vi.mock("sonner", () => ({ toast }))
vi.mock("@/hooks/use-media-query", () => ({
	PHONE_QUERY: "phone",
	useMediaQuery: () => false
}))

afterEach(() => {
	vi.restoreAllMocks()
	vi.clearAllMocks()
})

const lookups: BillLookups = {
	categories: new Map([["c1", "Utilities"]]),
	paymentTypes: new Map([["p1", "Credit card"]]),
	banks: new Map([["k1", "Nubank"]]),
	stores: new Map()
}
const hydro = billRow(
	{
		id: "b1",
		categoryId: "c1",
		paymentTypeId: "p1",
		bankId: "k1",
		storeId: null,
		description: "Hydro",
		amount: 105,
		startedAt: "2026-01-01",
		cancelledAt: null,
		monthsAlreadyPaid: 0
	} as never,
	lookups,
	new Date("2026-11-15T12:00:00Z")
)

function setup() {
	const patch = vi.spyOn(api, "patch").mockResolvedValue({})
	const onClose = vi.fn()
	const { wrapper, queryClient } = createQueryWrapper()
	const invalidate = vi.spyOn(queryClient, "invalidateQueries")
	render(<BillFormPanel open onClose={onClose} row={hydro} />, { wrapper })
	return { patch, onClose, invalidate }
}

const description = () => screen.getByRole("textbox", { name: /Description/ })
const amount = () => screen.getByRole("textbox", { name: /Amount/ })
const months = () =>
	screen.getByRole("textbox", { name: /Months already paid/ })
const save = () => userEvent.click(screen.getByRole("button", { name: "Save" }))

describe("BillFormPanel", () => {
	it("is titled and prefilled, with the read-only details", () => {
		setup()
		expect(screen.getByText("Edit Hydro")).toBeInTheDocument()
		expect(description()).toHaveValue("Hydro")
		expect(amount()).toHaveValue("105.00")
		expect(months()).toHaveValue("0")
		expect(screen.getByText(/Changes apply to months you open/)).toBeVisible()
		expect(screen.getByText("Utilities")).toBeVisible()
		expect(screen.getByText("Nubank")).toBeVisible()
		expect(screen.getByText("Jan 2026")).toBeVisible()
		expect(screen.getByText(/add a new one/)).toBeVisible()
	})

	it("sends only the changed amount, toasts and closes", async () => {
		const { patch, onClose } = setup()
		await userEvent.clear(amount())
		await userEvent.type(amount(), "11240")
		await save()
		await waitFor(() =>
			expect(patch).toHaveBeenCalledWith("recurring-expenses/b1", {
				amount: 112.4
			})
		)
		expect(toast.success).toHaveBeenCalledWith("Hydro saved")
		expect(onClose).toHaveBeenCalled()
	})

	it("sends the starting count and refreshes the expenses", async () => {
		const { patch, invalidate } = setup()
		await userEvent.clear(months())
		await userEvent.type(months(), "10")
		await save()
		await waitFor(() =>
			expect(patch).toHaveBeenCalledWith("recurring-expenses/b1", {
				monthsAlreadyPaid: 10
			})
		)
		await waitFor(() => expect(invalidate).toHaveBeenCalledTimes(2))
	})

	it("closes without a request when nothing changed", async () => {
		const { patch, onClose } = setup()
		await save()
		await waitFor(() => expect(onClose).toHaveBeenCalled())
		expect(patch).not.toHaveBeenCalled()
		expect(toast.success).not.toHaveBeenCalled()
	})

	it("blocks invalid values without a request", async () => {
		const { patch, onClose } = setup()
		await userEvent.clear(description())
		await userEvent.clear(amount())
		await userEvent.clear(months())
		await userEvent.type(months(), "1.5")
		await save()
		expect(description()).toBeInvalid()
		expect(amount()).toBeInvalid()
		expect(months()).toBeInvalid()
		expect(patch).not.toHaveBeenCalled()
		expect(onClose).not.toHaveBeenCalled()
	})

	it("says the bill is gone on a 404, refreshes the list and closes", async () => {
		const { patch, onClose, invalidate } = setup()
		patch.mockRejectedValue(new ApiError("nope", 404))
		await userEvent.type(description(), "2")
		await save()
		await waitFor(() => expect(onClose).toHaveBeenCalled())
		expect(toast.error).toHaveBeenCalledWith(
			"This recurring bill no longer exists."
		)
		expect(invalidate).toHaveBeenCalledWith({
			queryKey: ["recurring-expenses"]
		})
	})

	it("still closes when refreshing the list fails after a 404", async () => {
		const { patch, onClose, invalidate } = setup()
		patch.mockRejectedValue(new ApiError("nope", 404))
		invalidate.mockRejectedValue(new Error("offline"))
		await userEvent.type(description(), "2")
		await save()
		await waitFor(() => expect(onClose).toHaveBeenCalled())
	})

	it("ignores Escape while the request is pending", async () => {
		const { patch, onClose } = setup()
		patch.mockReturnValue(new Promise(() => undefined))
		await userEvent.type(description(), "2")
		await save()
		await waitFor(() => expect(patch).toHaveBeenCalled())
		await userEvent.keyboard("{Escape}")
		expect(onClose).not.toHaveBeenCalled()
	})

	it("keeps the form and what was typed on another failure", async () => {
		const { patch, onClose } = setup()
		patch.mockRejectedValue(new ApiError("boom", 500))
		await userEvent.type(description(), "2")
		await save()
		await waitFor(() =>
			expect(toast.error).toHaveBeenCalledWith(
				"Couldn't save the recurring bill. Try again."
			)
		)
		expect(onClose).not.toHaveBeenCalled()
		expect(description()).toHaveValue("Hydro2")
		expect(screen.getByRole("button", { name: "Save" })).toBeEnabled()
	})

	it("diffs against what filled the form when the bill refreshes underneath", async () => {
		const patch = vi.spyOn(api, "patch").mockResolvedValue({})
		const { wrapper } = createQueryWrapper()
		const { rerender } = render(
			<BillFormPanel open onClose={vi.fn()} row={hydro} />,
			{ wrapper }
		)
		// Someone else raised the amount to 120 while the panel was open
		rerender(
			<BillFormPanel
				open
				onClose={vi.fn()}
				row={{ ...hydro, amount: 120, bill: { ...hydro.bill, amount: 120 } }}
			/>
		)
		await userEvent.type(description(), "2")
		await save()
		await waitFor(() =>
			expect(patch).toHaveBeenCalledWith("recurring-expenses/b1", {
				description: "Hydro2"
			})
		)
	})

	it("closes from Cancel", async () => {
		const { onClose } = setup()
		await userEvent.click(screen.getByRole("button", { name: "Cancel" }))
		expect(onClose).toHaveBeenCalled()
	})
})
