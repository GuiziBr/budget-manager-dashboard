"use client"

import { Badge } from "@/components/ui/badge"
import { translations } from "@/constants/translations"
import { PHONE_QUERY, useMediaQuery } from "@/hooks/use-media-query"
import { formatCad } from "@/lib/money"
import { monthName, shortMonthLabel } from "@/lib/month"
import type { BillRow, LookupName } from "@/lib/recurring-rows"
import { type BillActions, BillRowMenu } from "./BillRowMenu"

const t = translations.recurring

const lookupText = (value: LookupName | null) =>
	value === null ? t.none : value.deleted ? t.deleted : value.name

const monthsText = (row: BillRow) =>
	row.status === "upcoming"
		? t.startsOn.replace("{month}", shortMonthLabel(row.startMonth))
		: t.monthN.replace("{n}", String(row.monthsRunning))

function EndsBadge({ row }: { row: BillRow }) {
	if (row.status !== "ending" || !row.lastMonth) return null
	return (
		<Badge variant="primary">
			{t.endsBadge.replace("{month}", monthName(row.lastMonth))}
		</Badge>
	)
}

const bankSuffix = (row: BillRow) =>
	row.bank ? ` · ${lookupText(row.bank)}` : ""

const cell = "px-3 py-3 text-sm text-foreground md:px-4"

function BillTable({ rows, label, ...actions }: BillListProps) {
	const head =
		"px-3 py-3 text-left font-semibold text-[13px] text-muted-foreground md:px-4"
	return (
		// relative: keeps any sr-only text inside the scroll area
		<div className="relative overflow-x-auto">
			<table aria-label={label} className="w-full min-w-[44rem]">
				<thead>
					<tr className="border-border border-b bg-background">
						<th scope="col" className={head}>
							{t.columns.description}
						</th>
						<th scope="col" className={`${head} text-right`}>
							{t.columns.amount}
						</th>
						<th scope="col" className={head}>
							{t.columns.category}
						</th>
						<th scope="col" className={head}>
							{t.columns.paymentType}
						</th>
						<th scope="col" className={head}>
							{t.columns.store}
						</th>
						<th scope="col" className={head}>
							{t.columns.starts}
						</th>
						<th scope="col" className={head}>
							{t.columns.monthsRunning}
						</th>
						<th scope="col" className="w-14 bg-background/60" />
					</tr>
				</thead>
				<tbody>
					{rows.map((row) => (
						<tr
							key={row.bill.id}
							className="border-border border-b last:border-b-0"
						>
							<td className={`${cell} font-medium`}>
								<span className="flex flex-wrap items-center gap-2">
									{row.description}
									<EndsBadge row={row} />
								</span>
							</td>
							<td className={`${cell} text-right tabular-nums`}>
								{formatCad(row.amount, { compact: true })}
							</td>
							<td className={cell}>{lookupText(row.category)}</td>
							<td className={cell}>
								{lookupText(row.paymentType)}
								{bankSuffix(row) && (
									<span className="block text-muted-foreground">
										{lookupText(row.bank)}
									</span>
								)}
							</td>
							<td className={cell}>{lookupText(row.store)}</td>
							<td className={`${cell} text-muted-foreground`}>
								{shortMonthLabel(row.startMonth)}
							</td>
							<td className={cell}>{monthsText(row)}</td>
							<td className="w-14 px-2 text-right">
								<BillRowMenu row={row} {...actions} />
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	)
}

function BillCards({ rows, label, ...actions }: BillListProps) {
	return (
		<ul aria-label={label} className="m-0 list-none p-0">
			{rows.map((row) => (
				<li
					key={row.bill.id}
					className="flex items-start justify-between gap-2 border-border border-b px-4 py-3 last:border-b-0"
				>
					<div className="min-w-0 flex-1">
						<div className="flex items-baseline justify-between gap-3">
							<span className="flex min-w-0 flex-wrap items-center gap-2 font-medium text-foreground">
								{row.description}
								<EndsBadge row={row} />
							</span>
							<span className="shrink-0 text-foreground text-sm tabular-nums">
								{formatCad(row.amount, { compact: true })}
							</span>
						</div>
						<p className="mt-0.5 text-muted-foreground text-sm">
							{lookupText(row.category)} · {lookupText(row.paymentType)}
							{bankSuffix(row)}
						</p>
						<p className="mt-0.5 text-muted-foreground text-sm">
							{monthsText(row)} · {shortMonthLabel(row.startMonth)}
						</p>
					</div>
					<BillRowMenu row={row} {...actions} />
				</li>
			))}
		</ul>
	)
}

interface BillListProps extends BillActions {
	rows: BillRow[]
	label: string
}

/** The bills of one section: a table on desktop, cards on the phone. */
export function BillList(props: BillListProps) {
	const isPhone = useMediaQuery(PHONE_QUERY)
	return isPhone ? <BillCards {...props} /> : <BillTable {...props} />
}
