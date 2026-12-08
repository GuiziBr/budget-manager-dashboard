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
import {
	RECURRING_EXPENSES_QUERY_KEY,
	useUpdateRecurringExpense
} from "@/hooks/use-recurring-expense"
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
}

/**
 * Reactivate a bill (R-07): clears `cancelledAt`, so the bill is added to the months
 * opened from now on. Months already open aren't changed.
 */
export function ReactivateBillDialog({
	open,
	onClose,
	row,
	returnFocusRef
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
			// The bill or something it uses was deleted: the list is out of date
			if (described.kind === "reactivateBlocked") {
				await queryClient
					.invalidateQueries({ queryKey: RECURRING_EXPENSES_QUERY_KEY })
					.catch(() => undefined)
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
					if (opener?.isConnected) {
						event.preventDefault()
						opener.focus()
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
					<Button type="button" onClick={confirm} disabled={isPending}>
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
