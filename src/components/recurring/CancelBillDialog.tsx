"use client"

import { useQueryClient } from "@tanstack/react-query"
import { Loader2 } from "lucide-react"
import { type RefObject, useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from "@/components/ui/dialog"
import { SelectMenu } from "@/components/ui/select-menu"
import { translations } from "@/constants/translations"
import { useBudgetPeriods } from "@/hooks/use-budget-periods"
import {
	RECURRING_EXPENSES_QUERY_KEY,
	useUpdateRecurringExpense
} from "@/hooks/use-recurring-expense"
import { describeApiError } from "@/lib/api-error-message"
import { currentMonth, monthIndex, monthLabel } from "@/lib/month"
import {
	buildCancelInput,
	cancelMonthOptions,
	currentLastMonth,
	openMonthsAfter
} from "@/lib/recurring-form"
import type { BillRow } from "@/lib/recurring-rows"

const t = translations.recurring.cancelDialog

interface CancelBillDialogProps {
	open: boolean
	onClose: () => void
	/** The bill being cancelled, or whose end month is being changed. */
	row: BillRow | null
	returnFocusRef?: RefObject<HTMLElement | null>
}

/**
 * Cancel a recurring bill (R-06): pick the last month it appears in. Months already
 * open keep their rows. A cancelled or ending bill comes back through Reactivate.
 */
export function CancelBillDialog({
	open,
	onClose,
	row,
	returnFocusRef
}: CancelBillDialogProps) {
	const [pending, setPending] = useState(false)
	// Kept after close so the dialog doesn't go blank while it fades out
	const [shown, setShown] = useState(row)
	useEffect(() => {
		if (row) setShown(row)
	}, [row])

	const ending = shown?.status === "ending"
	const description = shown?.description ?? ""
	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				if (!next && !pending) onClose()
			}}
		>
			<DialogContent
				className="sm:max-w-[425px]"
				onCloseAutoFocus={(event) => {
					const opener = returnFocusRef?.current
					if (opener?.isConnected) {
						event.preventDefault()
						opener.focus()
					}
				}}
			>
				<DialogHeader>
					<DialogTitle>
						{(ending ? t.changeEndTitle : t.title).replace(
							"{description}",
							() => description
						)}
					</DialogTitle>
					<DialogDescription>
						{t.description.replace("{description}", () => description)}
					</DialogDescription>
				</DialogHeader>
				{shown && (
					<CancelForm
						// The dialog stays mounted while it closes: a new key gives each bill fresh state
						key={shown.bill.id}
						row={shown}
						onClose={onClose}
						onPendingChange={setPending}
					/>
				)}
			</DialogContent>
		</Dialog>
	)
}

/**
 * The select's months at `now`. The bill's stored end month is offered only while it is
 * the current month or later: once it is past, the API refuses it (400).
 */
function optionsAt(bill: BillRow["bill"], now: Date) {
	const last = currentLastMonth(bill)
	const expired = last && monthIndex(last) < monthIndex(currentMonth(now))
	return cancelMonthOptions(now, expired ? null : last)
}

function CancelForm({
	row,
	onClose,
	onPendingChange
}: {
	row: BillRow
	onClose: () => void
	onPendingChange: (pending: boolean) => void
}) {
	const { bill } = row
	const queryClient = useQueryClient()
	const update = useUpdateRecurringExpense()
	const periods = useBudgetPeriods()
	// Rebuilt on a 400, when the UTC month rolled over while the dialog was open
	const [now, setNow] = useState(() => new Date())
	// An ending bill starts on its current last month, any other on the current month
	const [selected, setSelected] = useState(() => {
		const last = currentLastMonth(bill)
		const options = cancelMonthOptions(now, last)
		const match =
			last &&
			options.find((o) => o.value === buildCancelInput(last).cancelledAt)
		return (match || options[0]).value
	})

	const options = optionsAt(bill, now)
	const chosen = options.find((o) => o.value === selected) ?? options[0]
	const isPending = update.isPending

	useEffect(() => {
		onPendingChange(isPending)
		return () => onPendingChange(false)
	}, [isPending, onPendingChange])

	const reopened = openMonthsAfter(periods.data ?? [], chosen.month)

	const confirm = async () => {
		try {
			await update.mutateAsync({
				id: bill.id,
				...buildCancelInput(chosen.month)
			})
		} catch (error) {
			const described = describeApiError(error, { action: "cancelRecurring" })
			toast.error(described.message)
			if (described.kind === "recurringGone") {
				await queryClient
					.invalidateQueries({ queryKey: RECURRING_EXPENSES_QUERY_KEY })
					.catch(() => undefined)
				onClose()
			} else {
				// A refused date can mean the month rolled over: rebuild from the real month
				const fresh = new Date()
				if (
					currentMonth(fresh).month !== currentMonth(now).month ||
					currentMonth(fresh).year !== currentMonth(now).year
				) {
					setNow(fresh)
					const next = optionsAt(bill, fresh)
					if (!next.some((o) => o.value === selected))
						setSelected(next[0].value)
				}
			}
			return
		}
		const label = monthLabel(chosen.month)
		const current = currentMonth(now)
		const isCurrent =
			chosen.month.year === current.year && chosen.month.month === current.month
		toast.success(
			(isCurrent ? t.cancelled : t.willEnd)
				.replace("{description}", () => row.description)
				.replace("{month}", () => label)
		)
		onClose()
	}

	return (
		<>
			<div className="flex flex-col gap-3">
				<label
					htmlFor="cancel-bill-month"
					className="font-medium text-foreground text-sm"
				>
					{t.monthLabel}
				</label>
				<SelectMenu
					id="cancel-bill-month"
					options={options.map((o) => ({ id: o.value, name: o.label }))}
					value={chosen.value}
					onValueChange={setSelected}
					disabled={isPending}
					aria-describedby="cancel-bill-explanation"
				/>
				<div
					id="cancel-bill-explanation"
					className="flex flex-col gap-2 text-muted-foreground text-sm"
				>
					<p className="m-0">
						{t.explanation.replace("{month}", () => chosen.label)}
					</p>
					{reopened.length > 0 && (
						<p className="m-0 font-medium text-foreground">
							{(reopened.length === 1
								? t.openMonthsOne
								: t.openMonthsMany
							).replace("{months}", () => reopened.map(monthLabel).join(", "))}
						</p>
					)}
				</div>
			</div>
			<DialogFooter>
				<Button
					type="button"
					variant="outline"
					onClick={onClose}
					disabled={isPending}
				>
					{t.keep}
				</Button>
				<Button
					type="button"
					variant="destructive"
					onClick={confirm}
					disabled={isPending}
				>
					{isPending ? <Loader2 className="size-4 animate-spin" /> : t.confirm}
				</Button>
			</DialogFooter>
		</>
	)
}
