"use client"

import { EllipsisVertical } from "lucide-react"
import { useRef } from "react"
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import { translations } from "@/constants/translations"
import { type BillRow, canReactivate } from "@/lib/recurring-rows"

export interface BillActions {
	/** Each gets the row menu's button, to hand the focus back when the panel closes. */
	onEdit?: (row: BillRow, opener: HTMLElement | null) => void
	onCancel?: (row: BillRow, opener: HTMLElement | null) => void
	onReactivate?: (row: BillRow, opener: HTMLElement | null) => void
	onDelete?: (row: BillRow, opener: HTMLElement | null) => void
}

const t = translations.recurring

export function BillRowMenu({
	row,
	onEdit,
	onCancel,
	onReactivate,
	onDelete
}: BillActions & { row: BillRow }) {
	const triggerRef = useRef<HTMLButtonElement>(null)
	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<button
					ref={triggerRef}
					type="button"
					aria-label={t.rowActions.replace("{name}", () => row.description)}
					className="inline-flex size-11 cursor-pointer items-center justify-center rounded text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:size-8"
				>
					<EllipsisVertical className="size-4" aria-hidden="true" />
				</button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end">
				<DropdownMenuItem onSelect={() => onEdit?.(row, triggerRef.current)}>
					{t.menu.edit}
				</DropdownMenuItem>
				{row.status !== "cancelled" && (
					<DropdownMenuItem
						onSelect={() => onCancel?.(row, triggerRef.current)}
					>
						{row.status === "ending" ? t.menu.changeEnd : t.menu.cancel}
					</DropdownMenuItem>
				)}
				{canReactivate(row) && (
					<DropdownMenuItem
						onSelect={() => onReactivate?.(row, triggerRef.current)}
					>
						{t.menu.reactivate}
					</DropdownMenuItem>
				)}
				<DropdownMenuItem
					variant="destructive"
					onSelect={() => onDelete?.(row, triggerRef.current)}
				>
					{t.menu.delete}
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	)
}
