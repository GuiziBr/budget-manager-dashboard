"use client"

import Link from "next/link"
import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { ConfirmDeleteModal } from "@/components/ConfirmDeleteModal"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { translations } from "@/constants/translations"
import { useBanks } from "@/hooks/use-banks"
import { useCategories } from "@/hooks/use-categories"
import { usePaymentTypes } from "@/hooks/use-payment-types"
import {
	useDeleteRecurringExpense,
	useRecurringExpenses
} from "@/hooks/use-recurring-expense"
import { useStores } from "@/hooks/use-stores"
import { describeApiError, getApiErrorMessage } from "@/lib/api-error-message"
import { currentMonth, formatMonth } from "@/lib/month"
import { ADD_RECURRING_HREF } from "@/lib/navigation"
import {
	type BillLookups,
	type BillRow,
	billRow,
	canReactivate,
	splitBills
} from "@/lib/recurring-rows"
import { BillFormPanel } from "./BillFormPanel"
import { ActiveSection, CancelledSection } from "./BillSection"
import { CancelBillDialog } from "./CancelBillDialog"
import { ReactivateBillDialog } from "./ReactivateBillDialog"

const t = translations.recurring

const names = (items: { id: string; name: string }[]) =>
	new Map(items.map((item) => [item.id, item.name]))

// A bill is created by the Month screen's form, so Add goes there
function AddBillButton() {
	return (
		<Button asChild>
			<Link href={ADD_RECURRING_HREF}>{t.addBill}</Link>
		</Button>
	)
}

export function RecurringScreen() {
	const bills = useRecurringExpenses()
	const categories = useCategories()
	const paymentTypes = usePaymentTypes()
	const banks = useBanks()
	const stores = useStores()
	// Status and months running depend on the calendar month, so a new month recomputes the rows
	const month = formatMonth(currentMonth())
	const queries = [bills, categories, paymentTypes, banks, stores]

	const sections = useMemo(() => {
		if (!bills.data || !categories.data || !paymentTypes.data) return null
		if (!banks.data || !stores.data) return null
		const lookups: BillLookups = {
			categories: names(categories.data),
			paymentTypes: names(paymentTypes.data),
			banks: names(banks.data),
			stores: names(stores.data)
		}
		const now = new Date()
		return splitBills(bills.data.map((bill) => billRow(bill, lookups, now)))
	}, [
		bills.data,
		categories.data,
		paymentTypes.data,
		banks.data,
		stores.data,
		month
	])

	const [editingId, setEditingId] = useState<string | null>(null)
	const [cancellingId, setCancellingId] = useState<string | null>(null)
	const [reactivatingId, setReactivatingId] = useState<string | null>(null)
	const [deletingId, setDeletingId] = useState<string | null>(null)
	// The bill whose DELETE is in flight, so a late answer never touches another dialog
	const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)
	const remove = useDeleteRecurringExpense()
	const openerRef = useRef<HTMLElement | null>(null)
	// Where the focus lands when the deleted row's menu button is gone
	const listRef = useRef<HTMLDivElement>(null)
	const allRows = [...(sections?.active ?? []), ...(sections?.cancelled ?? [])]
	// Looked up by id so each overlay follows refreshes, and closes if its bill leaves the list
	const findRow = (id: string | null) =>
		(id && allRows.find((row) => row.bill.id === id)) || null
	const editing = findRow(editingId)
	// A cancelled bill has nothing to cancel, so the dialog closes if a refresh moves it there
	const cancelling = findRow(cancellingId)
	const cancelOpen = cancelling !== null && cancelling.status !== "cancelled"
	// A late answer from a closed session must not close the overlay of the one open now
	const closeEditing = () =>
		setEditingId((current) => (current === editingId ? null : current))
	const closeCancelling = () =>
		setCancellingId((current) => (current === cancellingId ? null : current))
	// Closes if a refresh makes the bill active, deleted, or blocked by a deleted lookup
	const reactivating = findRow(reactivatingId)
	const reactivateOpen = reactivating !== null && canReactivate(reactivating)
	// Forget the bill once it can't be reactivated, so a later refresh can't reopen the dialog
	useEffect(() => {
		if (reactivatingId !== null && !reactivateOpen) setReactivatingId(null)
	}, [reactivatingId, reactivateOpen])
	const closeReactivating = () =>
		setReactivatingId((current) =>
			current === reactivatingId ? null : current
		)
	const deleting = findRow(deletingId)
	// The dialog has no trigger of its own, so hand the focus back by hand
	const restoreFocus = () =>
		setTimeout(() => {
			const opener = openerRef.current
			;(opener?.isConnected ? opener : listRef.current)?.focus()
		}, 0)
	const closeDelete = () => {
		setDeletingId(null)
		restoreFocus()
	}
	// The newest dialog, readable from a request that finishes later
	const deletingIdRef = useRef(deletingId)
	deletingIdRef.current = deletingId
	// A refresh can remove the bill while its dialog is open: close it and hand the focus back
	useEffect(() => {
		if (deletingId !== null && deleting === null) {
			setDeletingId(null)
			restoreFocus()
		}
	}, [deletingId, deleting])
	const confirmDelete = async () => {
		if (!deleting) return
		const { id } = deleting.bill
		const { description } = deleting
		setPendingDeleteId(id)
		try {
			await remove.mutateAsync(id)
			toast.success(
				translations.recurring.deleteDialog.deleted.replace(
					"{description}",
					() => description
				)
			)
		} catch (error) {
			const described = describeApiError(error, { action: "deleteRecurring" })
			// Already gone counts as deleted: refresh quietly. Anything else says why
			if (described.kind === "alreadyDeleted") await bills.refetch()
			else toast.error(described.message)
		} finally {
			setPendingDeleteId((current) => (current === id ? null : current))
			// Another bill's dialog may be open by now: leave it alone
			if (deletingIdRef.current === id) closeDelete()
		}
	}
	const actions = {
		onEdit: (row: BillRow, opener: HTMLElement | null) => {
			openerRef.current = opener
			setEditingId(row.bill.id)
		},
		onCancel: (row: BillRow, opener: HTMLElement | null) => {
			openerRef.current = opener
			setCancellingId(row.bill.id)
		},
		onReactivate: (row: BillRow, opener: HTMLElement | null) => {
			openerRef.current = opener
			setReactivatingId(row.bill.id)
		},
		onDelete: (row: BillRow, opener: HTMLElement | null) => {
			openerRef.current = opener
			setDeletingId(row.bill.id)
		}
	}

	const isEmpty =
		sections !== null &&
		sections.active.length + sections.cancelled.length === 0
	const failed = queries.find((q) => q.isError)
	let body: React.ReactNode
	if (failed) {
		body = (
			<div
				role="alert"
				className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-5"
			>
				<div>
					<p className="font-medium text-foreground">{t.loadError}</p>
					<p className="text-muted-foreground text-sm">
						{getApiErrorMessage(failed.error, { action: "mutate" })}
					</p>
				</div>
				<Button
					variant="outline"
					onClick={() => {
						for (const q of queries) if (q.isError) q.refetch()
					}}
				>
					{t.retry}
				</Button>
			</div>
		)
	} else if (!sections) {
		body = (
			<div role="status" className="flex flex-col gap-3">
				<span className="sr-only">{t.loading}</span>
				<Skeleton className="h-12" />
				<Skeleton className="h-12" />
				<Skeleton className="h-12" />
			</div>
		)
	} else if (isEmpty) {
		body = (
			<div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card px-4 py-12 text-center">
				<p className="text-muted-foreground">{t.empty}</p>
				<AddBillButton />
			</div>
		)
	} else {
		body = (
			<>
				{sections.active.length > 0 && (
					<ActiveSection rows={sections.active} {...actions} />
				)}
				<CancelledSection rows={sections.cancelled} {...actions} />
			</>
		)
	}

	return (
		<main className="mx-auto flex max-w-[1120px] flex-col gap-4 px-4 pt-4 lg:h-full lg:px-5 lg:pt-6">
			<header className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h1 className="font-bold text-2xl text-foreground tracking-tight">
						{t.title}
					</h1>
				</div>
				{/* The empty state has its own button */}
				{!isEmpty && <AddBillButton />}
			</header>
			<div ref={listRef} tabIndex={-1} className="outline-none">
				{body}
			</div>
			<BillFormPanel
				open={editing !== null}
				onClose={closeEditing}
				row={editing}
				returnFocusRef={openerRef}
			/>
			<ConfirmDeleteModal
				isOpen={deleting !== null}
				onClose={closeDelete}
				onConfirm={confirmDelete}
				title={t.deleteDialog.title}
				description={t.deleteDialog.confirm.replace(
					"{description}",
					() => deleting?.description ?? ""
				)}
				isPending={deleting !== null && pendingDeleteId === deleting.bill.id}
			/>
			<CancelBillDialog
				open={cancelOpen}
				onClose={closeCancelling}
				row={cancelling}
				returnFocusRef={openerRef}
			/>
			<ReactivateBillDialog
				open={reactivateOpen}
				onClose={closeReactivating}
				row={reactivating}
				returnFocusRef={openerRef}
				fallbackFocusRef={listRef}
			/>
		</main>
	)
}
