"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useQueryClient } from "@tanstack/react-query"
import { DollarSign, Hash, Tags } from "lucide-react"
import { type RefObject, useEffect, useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import { DetailsSheet } from "@/components/DetailsSheet"
import { Button } from "@/components/ui/button"
import { FormField, fieldErrorId } from "@/components/ui/form-field"
import { Input } from "@/components/ui/input"
import { translations } from "@/constants/translations"
import {
	RECURRING_EXPENSES_QUERY_KEY,
	useUpdateRecurringExpense
} from "@/hooks/use-recurring-expense"
import { describeApiError } from "@/lib/api-error-message"
import { formatMoneyInput } from "@/lib/money"
import { shortMonthLabel } from "@/lib/month"
import {
	type BillFormValues,
	billFormSchema,
	billToFormValues,
	buildUpdateBillInput
} from "@/lib/recurring-form"
import type { BillRow, LookupName } from "@/lib/recurring-rows"

const t = translations.recurring.form
const tList = translations.recurring

const lookupText = (value: LookupName | null) => {
	if (!value) return tList.none
	return value.deleted ? tList.deleted : value.name
}

interface BillFormPanelProps {
	open: boolean
	onClose: () => void
	/** The bill being edited. */
	row: BillRow | null
	returnFocusRef?: RefObject<HTMLElement | null>
}

/**
 * Edit a recurring bill (R-04, R-05): a panel from the right on desktop, a full-height
 * sheet on the phone. Same shell as the Management and income forms.
 */
export function BillFormPanel({
	open,
	onClose,
	row,
	returnFocusRef
}: BillFormPanelProps) {
	// While a save is in flight the panel stays, so the user sees whether it worked
	const [saving, setSaving] = useState(false)
	// Kept after close so the sheet doesn't go blank while it slides out
	const [shown, setShown] = useState(row)
	useEffect(() => {
		if (row) setShown(row)
	}, [row])

	const description = shown?.description ?? ""
	return (
		<DetailsSheet
			open={open}
			onOpenChange={(next) => {
				if (!next && !saving) onClose()
			}}
			title={t.editTitle.replace("{description}", () => description)}
			titleClassName="text-xl"
			separated
			description={t.editDescription.replace(
				"{description}",
				() => description
			)}
			returnFocusRef={returnFocusRef}
			fullHeight
			initialFocus="#bill-description"
		>
			{shown && (
				<BillForm
					// The sheet stays mounted while it closes and the form reads its defaults
					// only on mount: a new key gives each bill a fresh form
					key={shown.bill.id}
					row={shown}
					onClose={onClose}
					onSavingChange={setSaving}
				/>
			)}
		</DetailsSheet>
	)
}

function ReadOnlyItem({ label, value }: { label: string; value: string }) {
	return (
		<div className="min-w-0">
			<dt className="text-muted-foreground text-xs">{label}</dt>
			<dd className="m-0 break-words font-medium text-foreground text-sm">
				{value}
			</dd>
		</div>
	)
}

function BillForm({
	row,
	onClose,
	onSavingChange
}: {
	row: BillRow
	onClose: () => void
	onSavingChange: (saving: boolean) => void
}) {
	// The bill the form was filled from. A refresh while the panel is open changes `row`
	// but not what is typed, so edits are diffed against this, never the refreshed bill:
	// an untouched field must not be sent just because its server value moved
	const [bill] = useState(row.bill)
	const queryClient = useQueryClient()
	const update = useUpdateRecurringExpense()
	const {
		register,
		control,
		handleSubmit,
		formState: { errors, isSubmitting }
	} = useForm<BillFormValues>({
		resolver: zodResolver(billFormSchema),
		defaultValues: billToFormValues(bill)
	})

	// Tells the panel to hold off dismissal (Close, Escape, outside click) during a save
	useEffect(() => {
		onSavingChange(isSubmitting)
		return () => onSavingChange(false)
	}, [isSubmitting, onSavingChange])

	const save = handleSubmit(async (values) => {
		const input = buildUpdateBillInput(bill, values)
		// Nothing changed: the API rejects an empty body, so there is nothing to send
		if (!input) {
			onClose()
			return
		}
		try {
			await update.mutateAsync({ id: bill.id, ...input })
		} catch (error) {
			const described = describeApiError(error, { action: "saveRecurring" })
			toast.error(described.message)
			if (described.kind === "recurringGone") {
				// Deleted meanwhile: refresh the list and close
				await queryClient
					.invalidateQueries({ queryKey: RECURRING_EXPENSES_QUERY_KEY })
					.catch(() => undefined)
				onClose()
			}
			// Otherwise the form keeps what was typed
			return
		}
		toast.success(
			t.saved.replace("{description}", () => values.description.trim())
		)
		onClose()
	})

	const describedBy = (id: string, invalid: boolean, hint?: string) =>
		[invalid ? fieldErrorId(id) : null, hint].filter(Boolean).join(" ") ||
		undefined
	const invalidClass = "border-danger focus-within:border-danger"

	return (
		<form noValidate onSubmit={save} className="flex min-h-0 flex-1 flex-col">
			<div className="flex flex-1 flex-col gap-4 overflow-y-auto px-5 pb-4">
				<p className="m-0 text-muted-foreground text-sm">{t.note}</p>
				<div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
					<dl className="m-0 grid grid-cols-2 gap-3">
						<ReadOnlyItem
							label={t.readOnly.category}
							value={lookupText(row.category)}
						/>
						<ReadOnlyItem
							label={t.readOnly.paymentType}
							value={lookupText(row.paymentType)}
						/>
						<ReadOnlyItem
							label={t.readOnly.bank}
							value={lookupText(row.bank)}
						/>
						<ReadOnlyItem
							label={t.readOnly.store}
							value={lookupText(row.store)}
						/>
						<ReadOnlyItem
							label={t.readOnly.starts}
							value={shortMonthLabel(row.startMonth)}
						/>
					</dl>
					<p className="m-0 text-muted-foreground text-xs">{t.readOnly.hint}</p>
				</div>

				<FormField
					id="bill-description"
					label={t.description}
					required
					error={errors.description?.message}
				>
					<Input
						id="bill-description"
						icon={Tags}
						autoComplete="off"
						aria-required="true"
						aria-invalid={!!errors.description}
						aria-describedby={describedBy(
							"bill-description",
							!!errors.description
						)}
						className={errors.description ? invalidClass : undefined}
						{...register("description")}
					/>
				</FormField>

				<FormField
					id="bill-amount"
					label={t.amount}
					required
					error={errors.amount?.message}
				>
					<Controller
						control={control}
						name="amount"
						render={({ field }) => (
							<Input
								id="bill-amount"
								ref={field.ref}
								name={field.name}
								value={field.value}
								// The digits fill in from the cents: 10050 reads 100.50
								onChange={(event) =>
									field.onChange(formatMoneyInput(event.target.value))
								}
								onBlur={field.onBlur}
								icon={DollarSign}
								inputMode="numeric"
								autoComplete="off"
								placeholder={translations.month.form.placeholders.amount}
								aria-required="true"
								aria-invalid={!!errors.amount}
								aria-describedby={describedBy("bill-amount", !!errors.amount)}
								className={errors.amount ? invalidClass : undefined}
							/>
						)}
					/>
				</FormField>

				<FormField
					id="bill-months-paid"
					label={t.monthsAlreadyPaid}
					error={errors.monthsAlreadyPaid?.message}
				>
					<Input
						id="bill-months-paid"
						icon={Hash}
						inputMode="numeric"
						autoComplete="off"
						aria-invalid={!!errors.monthsAlreadyPaid}
						aria-describedby={describedBy(
							"bill-months-paid",
							!!errors.monthsAlreadyPaid,
							"bill-months-paid-hint"
						)}
						className={errors.monthsAlreadyPaid ? invalidClass : undefined}
						{...register("monthsAlreadyPaid")}
					/>
					<p
						id="bill-months-paid-hint"
						className="m-0 text-muted-foreground text-sm"
					>
						{t.monthsAlreadyPaidHint}
					</p>
				</FormField>
			</div>
			<div className="flex shrink-0 flex-col gap-2 border-border border-t px-5 py-5">
				<Button type="submit" disabled={isSubmitting}>
					{t.save}
				</Button>
				<Button
					type="button"
					variant="outline"
					disabled={isSubmitting}
					onClick={onClose}
				>
					{t.cancel}
				</Button>
			</div>
		</form>
	)
}
