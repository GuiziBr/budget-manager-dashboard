// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ApiError, api } from "@/lib/api"
import { type BillLookups, billRow } from "@/lib/recurring-rows"
import { createQueryWrapper } from "@/test/query-wrapper"
import { ReactivateBillDialog } from "./ReactivateBillDialog"

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
vi.mock("sonner", () => ({ toast }))

const NOW = new Date("2026-11-15T12:00:00Z")

afterEach(() => {
	vi.restoreAllMocks()
	vi.clearAllMocks()
})

const lookups: BillLookups = {
	categories: new Map([["c1", "Entertainment"]]),
	paymentTypes: new Map([["p1", "Credit card"]]),
	banks: new Map(),
	stores: new Map()
}
const netflix = billRow(
	{
		id: "b1",
		categoryId: "c1",
		paymentTypeId: "p1",
		bankId: null,
		storeId: null,
		description: "Netflix",
		amount: 15,
		startedAt: "2026-01-01",
		cancelledAt: "2026-09-01",
		monthsAlreadyPaid: 0
	} as never,
	lookups,
	NOW
)

// Closes for real, which the mocked onClose of `setup` can't, so the focus hand-back runs
function Harness({
	opener,
	fallback
}: {
	opener: HTMLElement
	fallback: HTMLElement
}) {
	const [open, setOpen] = useState(true)
	return (
		<ReactivateBillDialog
			open={open}
			onClose={() => setOpen(false)}
			row={netflix}
			returnFocusRef={{ current: opener }}
			fallbackFocusRef={{ current: fallback }}
		/>
	)
}

function setup() {
	const patch = vi.spyOn(api, "patch").mockResolvedValue({})
	const onClose = vi.fn()
	const { wrapper, queryClient } = createQueryWrapper()
	const invalidate = vi.spyOn(queryClient, "invalidateQueries")
	render(<ReactivateBillDialog open onClose={onClose} row={netflix} />, {
		wrapper
	})
	return { patch, onClose, invalidate }
}

const confirm = () =>
	userEvent.click(screen.getByRole("button", { name: "Reactivate" }))

describe("ReactivateBillDialog", () => {
	it("says what reactivating does", () => {
		setup()
		expect(screen.getByText("Reactivate Netflix?")).toBeInTheDocument()
		expect(
			screen.getByText(
				"Netflix will be added to the months you open from now on. Months already open aren't changed."
			)
		).toBeVisible()
	})

	it("clears cancelledAt, toasts and closes", async () => {
		const { patch, onClose, invalidate } = setup()
		await confirm()
		await waitFor(() =>
			expect(patch).toHaveBeenCalledWith("recurring-expenses/b1", {
				cancelledAt: null
			})
		)
		expect(toast.success).toHaveBeenCalledWith("Netflix reactivated")
		expect(onClose).toHaveBeenCalled()
		expect(invalidate).toHaveBeenCalled()
	})

	it("keeps the bill as is without a request", async () => {
		const { patch, onClose } = setup()
		await userEvent.click(screen.getByRole("button", { name: "Keep as is" }))
		expect(onClose).toHaveBeenCalled()
		expect(patch).not.toHaveBeenCalled()
	})

	it("closes and refreshes when the backend refuses it with a 404", async () => {
		const { patch, onClose, invalidate } = setup()
		patch.mockRejectedValue(new ApiError("Not found", 404))
		await confirm()
		await waitFor(() => expect(onClose).toHaveBeenCalled())
		expect(toast.error).toHaveBeenCalledWith(
			"This bill can't be reactivated. It, or its category, payment type, bank or store, was deleted."
		)
		for (const queryKey of [
			["recurring-expenses"],
			["categories"],
			["payment-types"],
			["banks"],
			["stores"]
		]) {
			expect(invalidate).toHaveBeenCalledWith({ queryKey })
		}
		expect(toast.success).not.toHaveBeenCalled()
	})

	it("stays open on any other failure", async () => {
		const { patch, onClose } = setup()
		patch.mockRejectedValue(new ApiError("boom", 500))
		await confirm()
		await waitFor(() =>
			expect(toast.error).toHaveBeenCalledWith(
				"Couldn't reactivate the bill. Try again."
			)
		)
		expect(onClose).not.toHaveBeenCalled()
		expect(screen.getByText("Reactivate Netflix?")).toBeInTheDocument()
	})

	it("keeps the confirm button named while the request is pending", async () => {
		const { patch } = setup()
		patch.mockReturnValue(new Promise(() => undefined))
		await confirm()
		await waitFor(() =>
			expect(screen.getByRole("button", { name: "Reactivate" })).toBeDisabled()
		)
	})

	it("still closes when refreshing the lists fails after a 404", async () => {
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
		await waitFor(() =>
			expect(screen.getByRole("button", { name: "Reactivate" })).toBeDisabled()
		)
		await userEvent.keyboard("{Escape}")
		expect(onClose).not.toHaveBeenCalled()
	})

	it("hands the focus to the fallback when the opener is gone", async () => {
		// Never attached, like a menu button unmounted when the row moved sections
		const opener = document.createElement("button")
		const fallback = document.createElement("div")
		fallback.tabIndex = -1
		document.body.append(fallback)
		const { wrapper } = createQueryWrapper()
		render(<Harness opener={opener} fallback={fallback} />, { wrapper })
		await userEvent.click(screen.getByRole("button", { name: "Keep as is" }))
		await waitFor(() => expect(fallback).toHaveFocus())
		fallback.remove()
	})
})
