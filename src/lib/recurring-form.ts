import { z } from "zod"
import { translations } from "@/constants/translations"
import { parseMonthsAlreadyPaid } from "@/lib/expense-form"
import { checkMoney, formatMoneyInput, parseMoney } from "@/lib/money"
import { currentMonth, formatMonth, type Month, monthLabel } from "@/lib/month"
import { lastMonthOf } from "@/lib/recurring-rows"
import type {
	BudgetPeriod,
	RecurringExpense,
	UpdateRecurringExpenseInput
} from "@/types"

const t = translations.month.form.validation
const tRecurring = translations.recurring.form.validation

/** What the edit form holds while it is filled in: every field is text, `""` means empty. */
export interface BillFormValues {
	description: string
	amount: string
	monthsAlreadyPaid: string
}

export interface CancelMonthOption {
	month: Month
	// First day of the month, as the API takes it
	value: string
	label: string
}

/** How many months the cancel select offers: the current one and the next 11. */
const CANCEL_MONTHS = 12

export { parseMonthsAlreadyPaid }

export const billFormSchema = z
	.object({
		description: z.string().trim().min(1, t.description),
		amount: z.string(),
		monthsAlreadyPaid: z.string()
	})
	.superRefine((values, ctx) => {
		const amount = checkMoney(values.amount)
		if (amount !== "ok") {
			ctx.addIssue({
				code: "custom",
				path: ["amount"],
				message: amount === "tooLarge" ? t.amountTooLarge : t.amount
			})
		}
		if (parseMonthsAlreadyPaid(values.monthsAlreadyPaid) === null) {
			ctx.addIssue({
				code: "custom",
				path: ["monthsAlreadyPaid"],
				message: tRecurring.monthsAlreadyPaid
			})
		}
	})

/** The form filled with a bill's own values, for editing it. */
export function billToFormValues(bill: RecurringExpense): BillFormValues {
	return {
		description: bill.description,
		amount: formatMoneyInput(String(Math.round(bill.amount * 100))),
		monthsAlreadyPaid: String(bill.monthsAlreadyPaid)
	}
}

/**
 * The `PATCH /recurring-expenses/:id` body for an edited bill: only the fields that
 * changed, or `null` when nothing changed, since the API rejects an empty body.
 */
export function buildUpdateBillInput(
	bill: RecurringExpense,
	values: BillFormValues
): UpdateRecurringExpenseInput | null {
	const input: UpdateRecurringExpenseInput = {}
	const description = values.description.trim()
	if (description !== bill.description) input.description = description
	const amount = parseMoney(values.amount)
	if (
		amount !== null &&
		Math.round(amount * 100) !== Math.round(bill.amount * 100)
	) {
		input.amount = amount
	}
	const count = parseMonthsAlreadyPaid(values.monthsAlreadyPaid)
	if (count !== null && count !== bill.monthsAlreadyPaid) {
		input.monthsAlreadyPaid = count
	}
	return Object.keys(input).length > 0 ? input : null
}

const monthIndex = ({ year, month }: Month) => year * 12 + (month - 1)

const toOption = (month: Month): CancelMonthOption => ({
	month,
	value: `${formatMonth(month)}-01`,
	label: monthLabel(month)
})

/**
 * The months the cancel select offers: the current one and the next 11. The API sets no
 * upper limit, so a bill's current last month outside that range is added, in order,
 * and nothing is shortened by accident.
 */
export function cancelMonthOptions(
	now: Date,
	currentLast?: Month | null
): CancelMonthOption[] {
	const first = monthIndex(currentMonth(now))
	const months: Month[] = Array.from({ length: CANCEL_MONTHS }, (_, i) => {
		const index = first + i
		return { year: Math.floor(index / 12), month: (index % 12) + 1 }
	})
	if (
		currentLast &&
		!months.some((m) => monthIndex(m) === monthIndex(currentLast))
	) {
		months.push(currentLast)
		months.sort((a, b) => monthIndex(a) - monthIndex(b))
	}
	return months.map(toOption)
}

/** The body that makes `month` the last month the bill appears in. */
export function buildCancelInput(month: Month): UpdateRecurringExpenseInput {
	return { cancelledAt: `${formatMonth(month)}-01` }
}

/** The body that brings a cancelled or ending bill back: it appears in every month opened from now on. */
export function buildReactivateInput(): UpdateRecurringExpenseInput {
	return { cancelledAt: null }
}

/** The month an ending bill currently stops after, to preselect it; `null` while active. */
export function currentLastMonth(bill: RecurringExpense): Month | null {
	return lastMonthOf(bill)
}

/** The opened months after `month`, oldest first: they keep their row of a bill that ends at `month`. */
export function openMonthsAfter(
	periods: BudgetPeriod[],
	month: Month
): Month[] {
	return periods
		.map(({ year, month }): Month => ({ year, month }))
		.filter((m) => monthIndex(m) > monthIndex(month))
		.sort((a, b) => monthIndex(a) - monthIndex(b))
}
