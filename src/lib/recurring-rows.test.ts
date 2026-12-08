import { describe, expect, it } from "vitest"
import type { RecurringExpense } from "@/types"
import {
	type BillLookups,
	billRow,
	billStatus,
	canReactivate,
	monthsRunning,
	splitBills
} from "./recurring-rows"

const NOW = new Date("2026-11-15T10:00:00.000Z")

function bill(overrides: Partial<RecurringExpense> = {}): RecurringExpense {
	return {
		id: "r1",
		categoryId: "c1",
		paymentTypeId: "t1",
		bankId: "b1",
		storeId: "s1",
		description: "Rent",
		amount: 1500,
		startedAt: "2026-01-01",
		cancelledAt: null,
		monthsAlreadyPaid: 0,
		createdAt: "2026-01-01T00:00:00.000Z",
		updatedAt: "2026-01-01T00:00:00.000Z",
		deletedAt: null,
		...overrides
	}
}

const lookups: BillLookups = {
	categories: new Map([["c1", "Housing"]]),
	paymentTypes: new Map([["t1", "Credit Card"]]),
	banks: new Map([["b1", "Nubank"]]),
	stores: new Map([["s1", "Landlord"]])
}

describe("billStatus", () => {
	it("is active without a cancelledAt", () => {
		expect(billStatus(bill(), NOW)).toBe("active")
	})

	it("is ending when cancelledAt is the first day of the current month", () => {
		expect(billStatus(bill({ cancelledAt: "2026-11-01" }), NOW)).toBe("ending")
	})

	it("is ending when cancelledAt is a later month", () => {
		expect(billStatus(bill({ cancelledAt: "2026-12-01" }), NOW)).toBe("ending")
	})

	it("is cancelled when cancelledAt is the last day of the previous month", () => {
		expect(billStatus(bill({ cancelledAt: "2026-10-31" }), NOW)).toBe(
			"cancelled"
		)
	})

	it("is cancelled in January when the last month was December", () => {
		const january = new Date("2027-01-01T00:00:00.000Z")
		expect(billStatus(bill({ cancelledAt: "2026-12-01" }), january)).toBe(
			"cancelled"
		)
		expect(billStatus(bill({ cancelledAt: "2026-12-01" }), NOW)).toBe("ending")
	})

	it("reads a full timestamp", () => {
		expect(
			billStatus(bill({ cancelledAt: "2026-10-31T23:59:59.000Z" }), NOW)
		).toBe("cancelled")
	})

	it("is upcoming when it starts after the current month", () => {
		expect(billStatus(bill({ startedAt: "2026-12-01" }), NOW)).toBe("upcoming")
	})

	it("is not upcoming when it starts this month", () => {
		expect(billStatus(bill({ startedAt: "2026-11-01" }), NOW)).toBe("active")
	})

	it("rejects an unreadable date", () => {
		expect(() => billStatus(bill({ startedAt: "nope" }), NOW)).toThrow(
			"Unreadable date"
		)
	})
})

describe("monthsRunning", () => {
	it("counts January to November inclusive as 11", () => {
		expect(monthsRunning(bill(), NOW)).toBe(11)
	})

	it("adds the starting count", () => {
		expect(monthsRunning(bill({ monthsAlreadyPaid: 10 }), NOW)).toBe(21)
	})

	it("is 1 for a bill started this month", () => {
		expect(monthsRunning(bill({ startedAt: "2026-11-01" }), NOW)).toBe(1)
	})

	it("is the count plus 1 for a bill started this month with a starting count", () => {
		expect(
			monthsRunning(
				bill({ startedAt: "2026-11-01", monthsAlreadyPaid: 10 }),
				NOW
			)
		).toBe(11)
	})

	it("stops at the last month of a cancelled bill", () => {
		expect(monthsRunning(bill({ cancelledAt: "2026-09-01" }), NOW)).toBe(9)
	})

	it("keeps counting to the current month while ending", () => {
		expect(monthsRunning(bill({ cancelledAt: "2026-12-01" }), NOW)).toBe(11)
	})

	it("counts across a year end", () => {
		expect(
			monthsRunning(
				bill({ startedAt: "2025-11-01" }),
				new Date("2027-02-10T00:00:00.000Z")
			)
		).toBe(16)
	})

	it("never goes below 1 plus the starting count", () => {
		expect(
			monthsRunning(
				bill({ startedAt: "2027-03-01", monthsAlreadyPaid: 2 }),
				NOW
			)
		).toBe(3)
		expect(
			monthsRunning(
				bill({ startedAt: "2026-06-01", cancelledAt: "2026-03-01" }),
				NOW
			)
		).toBe(1)
	})
})

describe("billRow", () => {
	it("builds the display model with resolved names", () => {
		const row = billRow(bill({ cancelledAt: "2026-12-01" }), lookups, NOW)
		expect(row).toMatchObject({
			description: "Rent",
			amount: 1500,
			category: { name: "Housing", deleted: false },
			paymentType: { name: "Credit Card", deleted: false },
			bank: { name: "Nubank", deleted: false },
			store: { name: "Landlord", deleted: false },
			startMonth: { year: 2026, month: 1 },
			monthsRunning: 11,
			status: "ending",
			lastMonth: { year: 2026, month: 12 }
		})
	})

	it("has no last month while active", () => {
		expect(billRow(bill(), lookups, NOW).lastMonth).toBeNull()
	})

	it("gives null for an empty bank and store", () => {
		const row = billRow(bill({ bankId: null, storeId: null }), lookups, NOW)
		expect(row.bank).toBeNull()
		expect(row.store).toBeNull()
	})

	it("marks an id missing from the lookups as deleted", () => {
		const row = billRow(
			bill({
				categoryId: "gone",
				paymentTypeId: "gone",
				bankId: "gone",
				storeId: "gone"
			}),
			lookups,
			NOW
		)
		for (const cell of [row.category, row.paymentType, row.bank, row.store]) {
			expect(cell).toEqual({ name: "", deleted: true })
		}
	})
})

describe("canReactivate", () => {
	const can = (overrides: Partial<RecurringExpense>) =>
		canReactivate(billRow(bill(overrides), lookups, NOW))

	it("is offered on an ending bill", () => {
		expect(can({ cancelledAt: "2026-12-01" })).toBe(true)
	})

	it("is offered on a cancelled bill", () => {
		expect(can({ cancelledAt: "2026-10-01" })).toBe(true)
	})

	it("is not offered on an active bill", () => {
		expect(can({})).toBe(false)
	})

	it("is not offered on an upcoming bill", () => {
		expect(can({ startedAt: "2027-01-01" })).toBe(false)
	})

	it("is offered when the bank and store are empty", () => {
		expect(
			can({ cancelledAt: "2026-10-01", bankId: null, storeId: null })
		).toBe(true)
	})

	it.each(["categoryId", "paymentTypeId", "bankId", "storeId"] as const)(
		"is not offered when the %s was deleted",
		(field) => {
			expect(can({ cancelledAt: "2026-10-01", [field]: "gone" })).toBe(false)
		}
	)
})

describe("splitBills", () => {
	const row = (overrides: Partial<RecurringExpense>) =>
		billRow(bill(overrides), lookups, NOW)

	it("puts active, ending and upcoming under active, and cancelled apart", () => {
		const { active, cancelled } = splitBills([
			row({ id: "1", description: "Active" }),
			row({ id: "2", description: "Ending", cancelledAt: "2026-12-01" }),
			row({ id: "3", description: "Upcoming", startedAt: "2027-01-01" }),
			row({ id: "4", description: "Old", cancelledAt: "2026-09-01" })
		])
		expect(active.map((r) => r.description)).toEqual([
			"Active",
			"Ending",
			"Upcoming"
		])
		expect(cancelled.map((r) => r.description)).toEqual(["Old"])
	})

	it("sorts by description ignoring case without changing the input", () => {
		const input = [
			row({ description: "netflix" }),
			row({ description: "Hydro" }),
			row({ description: "Rent" }),
			row({ description: "internet" })
		]
		const { active } = splitBills(input)
		expect(active.map((r) => r.description)).toEqual([
			"Hydro",
			"internet",
			"netflix",
			"Rent"
		])
		expect(input.map((r) => r.description)).toEqual([
			"netflix",
			"Hydro",
			"Rent",
			"internet"
		])
	})

	it("returns empty sections for no bills", () => {
		expect(splitBills([])).toEqual({ active: [], cancelled: [] })
	})
})
