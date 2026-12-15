"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ApiError, api } from "@/lib/api"
import { LOOKUP_STALE_TIME_MS } from "@/lib/constants"
import { RECURRING_EXPENSES_QUERY_KEY } from "@/lib/query-keys"
import { shouldRetryQuery } from "@/lib/session-expiry"
import type { Id, RecurringExpense, UpdateRecurringExpenseInput } from "@/types"
import { EXPENSES_QUERY_KEY } from "./use-expenses"

export { RECURRING_EXPENSES_QUERY_KEY }

export function recurringExpenseQueryKey(id: Id | undefined) {
	return [...RECURRING_EXPENSES_QUERY_KEY, id] as const
}

/** The bill read answered 404: it was deleted. */
export const isBillDeleted = (error: unknown) =>
	error instanceof ApiError && error.status === 404

/**
 * One recurring bill. Read only while the details panel of a recurring row is
 * open, for the month the bill started. Pass `undefined` to skip the request.
 */
export function useRecurringExpense(id: Id | undefined) {
	return useQuery({
		queryKey: recurringExpenseQueryKey(id),
		queryFn: () => api.get<RecurringExpense>(`recurring-expenses/${id}`),
		enabled: id !== undefined,
		staleTime: LOOKUP_STALE_TIME_MS,
		// A deleted bill stays deleted: no point asking again
		// An expired session (401) is not retried either, so the redirect to login is immediate
		retry: (failures, error) =>
			!isBillDeleted(error) && shouldRetryQuery(failures, error)
	})
}

/** Every bill: active, cancelled and future. The API has no filter or paging. */
export function useRecurringExpenses() {
	return useQuery({
		queryKey: RECURRING_EXPENSES_QUERY_KEY,
		queryFn: () => api.get<RecurringExpense[]>("recurring-expenses"),
		staleTime: LOOKUP_STALE_TIME_MS
	})
}

/**
 * Edits a bill, cancels it (`cancelledAt` date) or reactivates it (`cancelledAt: null`). A new starting count changes the
 * `monthsRunning` of rows already generated, so it also refreshes the expenses.
 */
export function useUpdateRecurringExpense() {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: ({ id, ...input }: UpdateRecurringExpenseInput & { id: Id }) =>
			api.patch<RecurringExpense>(`recurring-expenses/${id}`, input),
		onSuccess: (_bill, { monthsAlreadyPaid }) =>
			Promise.all([
				queryClient.invalidateQueries({
					queryKey: RECURRING_EXPENSES_QUERY_KEY
				}),
				monthsAlreadyPaid !== undefined
					? queryClient.invalidateQueries({ queryKey: EXPENSES_QUERY_KEY })
					: undefined
			])
	})
}

export function useDeleteRecurringExpense() {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: (id: Id) => api.delete<void>(`recurring-expenses/${id}`),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: RECURRING_EXPENSES_QUERY_KEY })
	})
}
