"use client"

import { Badge } from "@/components/ui/badge"
import { translations } from "@/constants/translations"
import { formatCad } from "@/lib/money"
import { monthName, shortMonthLabel } from "@/lib/month"
import type { BillRow, LookupName } from "@/lib/recurring-rows"
import { cn } from "@/lib/utils"
import { type BillActions, BillRowMenu } from "./BillRowMenu"

const t = translations.recurring

const lookupText = ({ name, deleted }: LookupName) =>
	deleted ? t.deleted : name

// Category · payment type · bank. The store is left for the details panel.
const detailsText = (row: BillRow) =>
	[row.category, row.paymentType, row.bank]
		.filter((part): part is LookupName => part !== null)
		.map(lookupText)
		.join(" · ")

const monthsText = (row: BillRow) =>
	row.status === "upcoming"
		? t.startsOn.replace("{month}", shortMonthLabel(row.startMonth))
		: t.monthsSince
				.replace("{n}", String(row.monthsRunning))
				.replace("{month}", shortMonthLabel(row.startMonth))

function StatusBadge({ row }: { row: BillRow }) {
	if (!row.lastMonth) return null
	if (row.status === "ending")
		return (
			<Badge variant="primary">
				{t.endsBadge.replace("{month}", monthName(row.lastMonth))}
			</Badge>
		)
	if (row.status === "cancelled")
		return (
			<Badge>
				{t.cancelledBadge.replace("{month}", shortMonthLabel(row.lastMonth))}
			</Badge>
		)
	return null
}

interface BillListProps extends BillActions {
	rows: BillRow[]
	label: string
}

/**
 * The bills of one section, one row each: name and details on the left, the month count
 * in the middle (under the details on the phone), the amount and the menu on the right.
 */
export function BillList({ rows, label, ...actions }: BillListProps) {
	return (
		<ul aria-label={label} className="m-0 list-none border-border border-t p-0">
			{rows.map((row) => {
				const cancelled = row.status === "cancelled"
				return (
					<li
						key={row.bill.id}
						// One grid per row with the same columns everywhere, so each column lines up
						className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 border-border border-b px-5 py-3 last:border-b-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_7rem_auto] md:gap-x-4"
					>
						<div className="min-w-0">
							<p className="m-0 flex flex-wrap items-center gap-2">
								<span
									className={cn(
										"break-words font-semibold text-foreground",
										cancelled && "text-muted-foreground"
									)}
								>
									{row.description}
								</span>
								<StatusBadge row={row} />
							</p>
							<p className="m-0 mt-0.5 text-muted-foreground text-sm">
								{detailsText(row)}
							</p>
						</div>
						<p className="col-start-1 row-start-2 m-0 mt-0.5 text-left text-muted-foreground text-sm md:col-start-2 md:row-start-1 md:mt-0">
							{monthsText(row)}
						</p>
						<span
							className={cn(
								"col-start-2 row-start-1 self-start text-left font-semibold text-foreground tabular-nums md:col-start-3 md:self-center",
								cancelled && "font-medium text-muted-foreground line-through"
							)}
						>
							{formatCad(row.amount, { symbol: true })}
						</span>
						<div className="col-start-3 row-span-2 row-start-1 md:col-start-4 md:row-span-1">
							<BillRowMenu row={row} {...actions} />
						</div>
					</li>
				)
			})}
		</ul>
	)
}
