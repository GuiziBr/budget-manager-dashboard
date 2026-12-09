import { describe, expect, it } from "vitest"
import type { RecurringExpense } from "@/types"
import {
	billFormSchema,
	billToFormValues,
	buildCancelInput,
	buildReactivateInput,
	buildUpdateBillInput,
	cancelMonthOptions,
	currentLastMonth,
	openMonthsAfter,
	parseMonthsAlreadyPaid
} from "./recurring-form"

const bill: RecurringExpense = {
	id: "b1",
	categoryId: "c1",
	paymentTypeId: "p1",
	bankId: null,
	storeId: null,
	description: "Hydro",
	amount: 105,
	startedAt: "2026-01-01",
	cancelledAt: null,
	monthsAlreadyPaid: 0,
	createdAt: "2026-01-01",
	updatedAt: "2026-01-01",
	deletedAt: null
}

const values = (over: Partial<ReturnType<typeof billToFormValues>> = {}) => ({
	...billToFormValues(bill),
	...over
})

const issues = (v: ReturnType<typeof values>) => {
	const result = billFormSchema.safeParse(v)
	return result.success ? [] : result.error.issues.map((i) => String(i.path[0]))
}

describe("billFormSchema", () => {
	it("accepts the prefilled form", () => {
		expect(issues(values())).toEqual([])
	})

	it("trims the description and rejects an empty one", () => {
		const parsed = billFormSchema.parse(values({ description: "  Rent  " }))
		expect(parsed.description).toBe("Rent")
		expect(issues(values({ description: "   " }))).toEqual(["description"])
	})

	it.each(["", "0", "10.123", "abc", "100,000,000.00"])(
		"rejects the amount %j",
		(amount) => {
			expect(issues(values({ amount }))).toEqual(["amount"])
		}
	)

	it("uses the too-large message above the limit", () => {
		const result = billFormSchema.safeParse(
			values({ amount: "100,000,000.00" })
		)
		expect(result.success ? "" : result.error.issues[0].message).toMatch(
			/can't be more/
		)
	})

	it("rejects a starting count too large to be exact", () => {
		expect(parseMonthsAlreadyPaid("9".repeat(400))).toBeNull()
		expect(issues(values({ monthsAlreadyPaid: "9".repeat(400) }))).toEqual([
			"monthsAlreadyPaid"
		])
	})

	it.each(["-1", "1.5", "x", "1e2"])("rejects the starting count %j", (n) => {
		expect(issues(values({ monthsAlreadyPaid: n }))).toEqual([
			"monthsAlreadyPaid"
		])
	})

	it("treats an empty starting count as 0", () => {
		expect(issues(values({ monthsAlreadyPaid: "" }))).toEqual([])
		expect(parseMonthsAlreadyPaid(" ")).toBe(0)
		expect(parseMonthsAlreadyPaid("12")).toBe(12)
	})
})

describe("billToFormValues", () => {
	it("formats the amount and count as the form holds them", () => {
		expect(
			billToFormValues({ ...bill, amount: 1250.5, monthsAlreadyPaid: 10 })
		).toEqual({
			description: "Hydro",
			amount: "1,250.50",
			monthsAlreadyPaid: "10"
		})
	})
})

describe("buildUpdateBillInput", () => {
	it("returns null when nothing changed", () => {
		expect(buildUpdateBillInput(bill, values())).toBeNull()
	})

	it("returns null for the same amount typed differently or a padded description", () => {
		expect(
			buildUpdateBillInput(
				bill,
				values({ amount: "105", description: " Hydro " })
			)
		).toBeNull()
		expect(
			buildUpdateBillInput(bill, values({ monthsAlreadyPaid: "" }))
		).toBeNull()
	})

	it("ignores float noise in the stored amount", () => {
		const noisy = { ...bill, amount: 0.1 + 0.2 }
		expect(buildUpdateBillInput(noisy, values({ amount: "0.30" }))).toBeNull()
	})

	it("sends only the fields that changed", () => {
		expect(buildUpdateBillInput(bill, values({ amount: "112.40" }))).toEqual({
			amount: 112.4
		})
		expect(
			buildUpdateBillInput(bill, values({ description: " Electricity " }))
		).toEqual({ description: "Electricity" })
		expect(
			buildUpdateBillInput(bill, values({ monthsAlreadyPaid: "10" }))
		).toEqual({ monthsAlreadyPaid: 10 })
	})

	it("sends several changed fields together", () => {
		expect(
			buildUpdateBillInput(
				bill,
				values({
					description: "Power",
					amount: "1,000.00",
					monthsAlreadyPaid: "3"
				})
			)
		).toEqual({ description: "Power", amount: 1000, monthsAlreadyPaid: 3 })
	})

	it("skips fields that aren't valid", () => {
		expect(
			buildUpdateBillInput(
				bill,
				values({ amount: "abc", monthsAlreadyPaid: "-1" })
			)
		).toBeNull()
	})
})

describe("cancelMonthOptions", () => {
	const now = new Date("2026-11-15T12:00:00Z")

	it("lists the current month and the next 11 across the year end", () => {
		const options = cancelMonthOptions(now)
		expect(options).toHaveLength(12)
		expect(options[0]).toEqual({
			month: { year: 2026, month: 11 },
			value: "2026-11-01",
			label: "November 2026"
		})
		expect(options[1].value).toBe("2026-12-01")
		expect(options[2].value).toBe("2027-01-01")
		expect(options[11].value).toBe("2027-10-01")
	})

	it("does not duplicate a last month inside the range", () => {
		const options = cancelMonthOptions(now, { year: 2027, month: 3 })
		expect(options).toHaveLength(12)
		expect(options.filter((o) => o.value === "2027-03-01")).toHaveLength(1)
	})

	it("adds a last month beyond the range once, in order", () => {
		const options = cancelMonthOptions(now, { year: 2028, month: 12 })
		expect(options).toHaveLength(13)
		expect(options[12].value).toBe("2028-12-01")
	})

	it("keeps order when the last month is before the range", () => {
		const options = cancelMonthOptions(now, { year: 2026, month: 9 })
		expect(options[0].value).toBe("2026-09-01")
		expect(options).toHaveLength(13)
	})

	it("uses the UTC month at a boundary", () => {
		const options = cancelMonthOptions(new Date("2026-12-31T23:59:59Z"))
		expect(options[0].value).toBe("2026-12-01")
	})
})

describe("buildReactivateInput", () => {
	it("clears the cancellation with null, which JSON keeps", () => {
		expect(buildReactivateInput()).toEqual({ cancelledAt: null })
		expect(JSON.stringify(buildReactivateInput())).toBe('{"cancelledAt":null}')
	})
})

describe("buildCancelInput and currentLastMonth", () => {
	it("sends the first day of the chosen month", () => {
		expect(buildCancelInput({ year: 2027, month: 3 })).toEqual({
			cancelledAt: "2027-03-01"
		})
	})

	it("reads the last month of an ending bill", () => {
		expect(currentLastMonth({ ...bill, cancelledAt: "2026-12-01" })).toEqual({
			year: 2026,
			month: 12
		})
		expect(currentLastMonth(bill)).toBeNull()
	})
})

describe("openMonthsAfter", () => {
	const period = (year: number, month: number) =>
		({ id: `${year}-${month}`, year, month }) as never

	it("lists the opened months after the given one, oldest first", () => {
		const periods = [period(2027, 1), period(2026, 10), period(2026, 12)]
		expect(openMonthsAfter(periods, { year: 2026, month: 11 })).toEqual([
			{ year: 2026, month: 12 },
			{ year: 2027, month: 1 }
		])
	})

	it("leaves out the month itself and earlier ones", () => {
		const periods = [period(2026, 10), period(2026, 11)]
		expect(openMonthsAfter(periods, { year: 2026, month: 11 })).toEqual([])
		expect(openMonthsAfter([], { year: 2026, month: 11 })).toEqual([])
	})
})
