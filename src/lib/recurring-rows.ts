import { currentMonth, type Month, parseMonth } from "@/lib/month"
import type { Id, RecurringExpense } from "@/types"

export type BillStatus = "active" | "ending" | "cancelled" | "upcoming"

export interface BillLookups {
	categories: ReadonlyMap<Id, string>
	paymentTypes: ReadonlyMap<Id, string>
	banks: ReadonlyMap<Id, string>
	stores: ReadonlyMap<Id, string>
}

export interface LookupName {
	name: string
	// The id isn't in the loaded list: the record was deleted after the bill was made
	deleted: boolean
}

export interface BillRow {
	bill: RecurringExpense
	description: string
	amount: number
	category: LookupName
	paymentType: LookupName
	// Null when the bill has no bank or store
	bank: LookupName | null
	store: LookupName | null
	startMonth: Month
	monthsRunning: number
	status: BillStatus
	// The last month the bill appears in, null while active
	lastMonth: Month | null
}

export interface BillSections {
	active: BillRow[]
	cancelled: BillRow[]
}

const DELETED_NAME = ""

const monthIndex = ({ year, month }: Month) => year * 12 + (month - 1)

// Dates arrive as YYYY-MM-DD or a full timestamp; the month is read in UTC like the backend
export const monthOf = (iso: string): Month => {
	const month = parseMonth(iso.slice(0, 7))
	if (!month) throw new Error(`Unreadable date: ${iso}`)
	return month
}

export const lastMonthOf = (bill: RecurringExpense): Month | null =>
	bill.cancelledAt ? monthOf(bill.cancelledAt) : null

export function billStatus(bill: RecurringExpense, now: Date): BillStatus {
	const current = monthIndex(currentMonth(now))
	if (monthIndex(monthOf(bill.startedAt)) > current) return "upcoming"
	const last = lastMonthOf(bill)
	if (!last) return "active"
	return monthIndex(last) < current ? "cancelled" : "ending"
}

// Same definition as the backend's `monthsRunning` on expense rows: the starting
// count plus the calendar months from the start month to the reference month, inclusive
export function monthsRunning(bill: RecurringExpense, now: Date): number {
	const status = billStatus(bill, now)
	const last = lastMonthOf(bill)
	const reference = status === "cancelled" && last ? last : currentMonth(now)
	const elapsed =
		monthIndex(reference) - monthIndex(monthOf(bill.startedAt)) + 1
	return bill.monthsAlreadyPaid + Math.max(elapsed, 1)
}

const resolve = (id: Id, names: ReadonlyMap<Id, string>): LookupName => {
	const name = names.get(id)
	return name === undefined
		? { name: DELETED_NAME, deleted: true }
		: { name, deleted: false }
}

const resolveOptional = (
	id: Id | null,
	names: ReadonlyMap<Id, string>
): LookupName | null => (id === null ? null : resolve(id, names))

export function billRow(
	bill: RecurringExpense,
	lookups: BillLookups,
	now: Date
): BillRow {
	return {
		bill,
		description: bill.description,
		amount: bill.amount,
		category: resolve(bill.categoryId, lookups.categories),
		paymentType: resolve(bill.paymentTypeId, lookups.paymentTypes),
		bank: resolveOptional(bill.bankId, lookups.banks),
		store: resolveOptional(bill.storeId, lookups.stores),
		startMonth: monthOf(bill.startedAt),
		monthsRunning: monthsRunning(bill, now),
		status: billStatus(bill, now),
		lastMonth: lastMonthOf(bill)
	}
}

/**
 * Reactivate is offered on ending and cancelled bills. The backend refuses it (404) when
 * the category, payment type, bank or store was deleted, so those bills don't get the entry.
 */
export function canReactivate(row: BillRow): boolean {
	if (row.status !== "ending" && row.status !== "cancelled") return false
	return ![row.category, row.paymentType, row.bank, row.store].some(
		(lookup) => lookup?.deleted
	)
}

const byDescription = (a: BillRow, b: BillRow) =>
	a.description.localeCompare(b.description, undefined, {
		sensitivity: "base"
	})

// Active holds active, ending and upcoming bills; each section is sorted by description
export function splitBills(rows: readonly BillRow[]): BillSections {
	const cancelled = rows.filter((row) => row.status === "cancelled")
	const active = rows.filter((row) => row.status !== "cancelled")
	return {
		active: active.sort(byDescription),
		cancelled: cancelled.sort(byDescription)
	}
}
