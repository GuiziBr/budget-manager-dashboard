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
import { translations } from "@/constants/translations"
import { BANKS_QUERY_KEY } from "@/hooks/use-banks"
import { CATEGORIES_QUERY_KEY } from "@/hooks/use-categories"
import { PAYMENT_TYPES_QUERY_KEY } from "@/hooks/use-payment-types"
import {
	RECURRING_EXPENSES_QUERY_KEY,
	useUpdateRecurringExpense
} from "@/hooks/use-recurring-expense"
import { STORES_QUERY_KEY } from "@/hooks/use-stores"
import { describeApiError } from "@/lib/api-error-message"
import { buildReactivateInput } from "@/lib/recurring-form"
import type { BillRow } from "@/lib/recurring-rows"

const t = translations.recurring.reactivateDialog

interface ReactivateBillDialogProps {
	open: boolean
	onClose: () => void
	/** The ending or cancelled bill being brought back. */
	row: BillRow | null
	returnFocusRef?: RefObject<HTMLElement | null>
	/** Takes the focus when the opener is gone, as when the bill's row moves to Active. */
	fallbackFocusRef?: RefObject<HTMLElement | null>
}

/**
 * Reactivate a bill (R-07): clears `cancelledAt`, so the bill is added to the months
 * opened from now on. Months already open aren't changed.
 */
export function ReactivateBillDialog({
	open,
	onClose,
	row,
	returnFocusRef,
	fallbackFocusRef
}: ReactivateBillDialogProps) {
	const queryClient = useQueryClient()
	const update = useUpdateRecurringExpense()
	// Kept after close so the dialog doesn't go blank while it fades out
	const [shown, setShown] = useState(row)
	useEffect(() => {
		if (row) setShown(row)
	}, [row])

	const description = shown?.description ?? ""
	const isPending = update.isPending

	const confirm = async () => {
		if (!shown) return
		try {
			await update.mutateAsync({ id: shown.bill.id, ...buildReactivateInput() })
		} catch (error) {
			const described = describeApiError(error, {
				action: "reactivateRecurring"
			})
			toast.error(described.message)
			// The bill or something it uses was deleted. Refresh the lookups too: a cached
			// list that still has the deleted record would keep offering Reactivate
			if (described.kind === "reactivateBlocked") {
				await Promise.all(
					[
						RECURRING_EXPENSES_QUERY_KEY,
						CATEGORIES_QUERY_KEY,
						PAYMENT_TYPES_QUERY_KEY,
						BANKS_QUERY_KEY,
						STORES_QUERY_KEY
					].map((queryKey) => queryClient.invalidateQueries({ queryKey }))
				).catch(() => undefined)
				onClose()
			}
			return
		}
		toast.success(t.reactivated.replace("{description}", () => description))
		onClose()
	}

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				if (!next && !isPending) onClose()
			}}
		>
			<DialogContent
				className="sm:max-w-[425px]"
				onCloseAutoFocus={(event) => {
					const opener = returnFocusRef?.current
					const target = opener?.isConnected
						? opener
						: fallbackFocusRef?.current
					if (target?.isConnected) {
						event.preventDefault()
						target.focus()
					}
				}}
			>
				<DialogHeader>
					<DialogTitle>
						{t.title.replace("{description}", () => description)}
					</DialogTitle>
					<DialogDescription>
						{t.description.replace("{description}", () => description)}
					</DialogDescription>
				</DialogHeader>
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
						onClick={confirm}
						disabled={isPending}
						aria-label={t.confirm}
					>
						{isPending ? (
							<Loader2 className="size-4 animate-spin" />
						) : (
							t.confirm
						)}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}
