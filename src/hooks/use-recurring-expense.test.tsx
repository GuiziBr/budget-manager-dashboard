// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ApiError, api } from "@/lib/api"
import { createQueryWrapper } from "@/test/query-wrapper"
import { EXPENSES_QUERY_KEY } from "./use-expenses"
import {
	RECURRING_EXPENSES_QUERY_KEY,
	useDeleteRecurringExpense,
	useRecurringExpense,
	useRecurringExpenses,
	useUpdateRecurringExpense
} from "./use-recurring-expense"

afterEach(() => {
	vi.restoreAllMocks()
})

const bill = {
	id: "r1",
	categoryId: "c1",
	paymentTypeId: "pt1",
	bankId: null,
	storeId: null,
	description: "Hydro",
	amount: 120,
	startedAt: "2026-01-01",
	cancelledAt: null,
	monthsAlreadyPaid: 0,
	createdAt: "2026-01-01T00:00:00.000Z",
	updatedAt: "2026-01-01T00:00:00.000Z",
	deletedAt: null
}

describe("useRecurringExpense", () => {
	it("loads the bill by id", async () => {
		const get = vi.spyOn(api, "get").mockResolvedValue(bill)
		const { wrapper } = createQueryWrapper()

		const { result } = renderHook(() => useRecurringExpense("r1"), { wrapper })

		await waitFor(() => expect(result.current.isSuccess).toBe(true))
		expect(result.current.data).toEqual(bill)
		expect(get).toHaveBeenCalledWith("recurring-expenses/r1")
	})

	it.each([
		[401, 1],
		[404, 1],
		[500, 2]
	])(
		"a %i answer is asked %i time(s) before giving up the first retry",
		async (status, calls) => {
			const get = vi
				.spyOn(api, "get")
				.mockRejectedValue(new ApiError("x", status))
			const { wrapper } = createQueryWrapper()
			const { result } = renderHook(() => useRecurringExpense("r1"), {
				wrapper
			})

			await waitFor(() =>
				expect(get.mock.calls.length).toBeGreaterThanOrEqual(1)
			)
			if (status === 500) {
				await waitFor(() => expect(get).toHaveBeenCalledTimes(calls), {
					timeout: 3000
				})
			} else {
				await waitFor(() => expect(result.current.isError).toBe(true))
				expect(get).toHaveBeenCalledTimes(calls)
			}
		}
	)

	it("does not request anything without an id", () => {
		const get = vi.spyOn(api, "get")
		const { wrapper } = createQueryWrapper()

		renderHook(() => useRecurringExpense(undefined), { wrapper })

		expect(get).not.toHaveBeenCalled()
	})
})

describe("useRecurringExpenses", () => {
	it("loads every bill", async () => {
		const get = vi.spyOn(api, "get").mockResolvedValue([bill])
		const { wrapper } = createQueryWrapper()

		const { result } = renderHook(() => useRecurringExpenses(), { wrapper })

		await waitFor(() => expect(result.current.isSuccess).toBe(true))
		expect(result.current.data).toEqual([bill])
		expect(get).toHaveBeenCalledWith("recurring-expenses")
	})
})

describe("useUpdateRecurringExpense", () => {
	it("patches only the given fields and refreshes the bills", async () => {
		const patch = vi.spyOn(api, "patch").mockResolvedValue(bill)
		const { wrapper, queryClient } = createQueryWrapper()
		const invalidate = vi.spyOn(queryClient, "invalidateQueries")

		const { result } = renderHook(() => useUpdateRecurringExpense(), {
			wrapper
		})
		await act(() =>
			result.current.mutateAsync({ id: "r1", description: "Water" })
		)

		expect(patch).toHaveBeenCalledWith("recurring-expenses/r1", {
			description: "Water"
		})
		expect(invalidate).toHaveBeenCalledWith({
			queryKey: RECURRING_EXPENSES_QUERY_KEY
		})
		expect(invalidate).not.toHaveBeenCalledWith({
			queryKey: EXPENSES_QUERY_KEY
		})
	})

	it("reactivates with cancelledAt null and refreshes only the bills", async () => {
		const patch = vi.spyOn(api, "patch").mockResolvedValue(bill)
		const { wrapper, queryClient } = createQueryWrapper()
		const invalidate = vi.spyOn(queryClient, "invalidateQueries")

		const { result } = renderHook(() => useUpdateRecurringExpense(), {
			wrapper
		})
		await act(() => result.current.mutateAsync({ id: "r1", cancelledAt: null }))

		expect(patch).toHaveBeenCalledWith("recurring-expenses/r1", {
			cancelledAt: null
		})
		expect(invalidate).toHaveBeenCalledWith({
			queryKey: RECURRING_EXPENSES_QUERY_KEY
		})
		expect(invalidate).not.toHaveBeenCalledWith({
			queryKey: EXPENSES_QUERY_KEY
		})
	})

	it("also refreshes the expenses when the starting count changes", async () => {
		vi.spyOn(api, "patch").mockResolvedValue(bill)
		const { wrapper, queryClient } = createQueryWrapper()
		const invalidate = vi.spyOn(queryClient, "invalidateQueries")

		const { result } = renderHook(() => useUpdateRecurringExpense(), {
			wrapper
		})
		await act(() =>
			result.current.mutateAsync({ id: "r1", monthsAlreadyPaid: 0 })
		)

		expect(invalidate).toHaveBeenCalledWith({
			queryKey: RECURRING_EXPENSES_QUERY_KEY
		})
		expect(invalidate).toHaveBeenCalledWith({ queryKey: EXPENSES_QUERY_KEY })
	})

	it("refreshes nothing when the request fails", async () => {
		vi.spyOn(api, "patch").mockRejectedValue(new Error("boom"))
		const { wrapper, queryClient } = createQueryWrapper()
		const invalidate = vi.spyOn(queryClient, "invalidateQueries")

		const { result } = renderHook(() => useUpdateRecurringExpense(), {
			wrapper
		})
		await act(() =>
			result.current
				.mutateAsync({ id: "r1", cancelledAt: "2026-12-01" })
				.catch(() => undefined)
		)

		expect(invalidate).not.toHaveBeenCalled()
	})
})

describe("useDeleteRecurringExpense", () => {
	it("deletes the bill and refreshes the list", async () => {
		const del = vi.spyOn(api, "delete").mockResolvedValue(undefined)
		const { wrapper, queryClient } = createQueryWrapper()
		const invalidate = vi.spyOn(queryClient, "invalidateQueries")

		const { result } = renderHook(() => useDeleteRecurringExpense(), {
			wrapper
		})
		await act(() => result.current.mutateAsync("r1"))

		expect(del).toHaveBeenCalledWith("recurring-expenses/r1")
		expect(invalidate).toHaveBeenCalledWith({
			queryKey: RECURRING_EXPENSES_QUERY_KEY
		})
	})

	it("refreshes nothing when the request fails", async () => {
		vi.spyOn(api, "delete").mockRejectedValue(new Error("boom"))
		const { wrapper, queryClient } = createQueryWrapper()
		const invalidate = vi.spyOn(queryClient, "invalidateQueries")

		const { result } = renderHook(() => useDeleteRecurringExpense(), {
			wrapper
		})
		await act(() => result.current.mutateAsync("r1").catch(() => undefined))

		expect(invalidate).not.toHaveBeenCalled()
	})
})
