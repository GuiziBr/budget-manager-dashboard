"use client"

import {
	ChevronDown,
	ChevronLeft,
	ChevronRight,
	Ellipsis,
	Trash2
} from "lucide-react"
import type { RefObject } from "react"
import { AddMenu, type AddMenuActions } from "@/components/month/AddMenu"
import { PastMonthPill } from "@/components/month/PastMonthPill"
import { Button } from "@/components/ui/button"
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import { translations } from "@/constants/translations"
import { PHONE_QUERY, useMediaQuery } from "@/hooks/use-media-query"
import { useMonthAccess } from "@/hooks/use-month-access"
import { groupPeriodsByYear, monthLabel } from "@/lib/month"

export interface MonthHeaderActions extends AddMenuActions {
	/** Delete month shows when given; it asks for confirmation itself. */
	onDeleteMonth?: () => void
	/** Why the month can't be deleted yet; the entry then shows it and does nothing. */
	deleteMonthDisabledReason?: string
	/** Receives the month switcher, so a panel with no opener can return the focus there. */
	switcherRef?: RefObject<HTMLButtonElement | null>
}

export function MonthHeader({
	onDeleteMonth,
	deleteMonthDisabledReason,
	switcherRef,
	...actions
}: MonthHeaderActions) {
	const { month, periods, prev, next, select, state, canEdit } =
		useMonthAccess()
	const isPhone = useMediaQuery(PHONE_QUERY)
	const groups = groupPeriodsByYear(periods)
	const t = translations.month

	const monthMenu = onDeleteMonth && (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button
					variant="outline"
					size="icon"
					className={`rounded-[10px] shadow-none ${isPhone ? "order-2 size-10" : ""}`}
					aria-label={t.moreActions}
				>
					<Ellipsis className="size-4" />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-60 p-1.5">
				<DropdownMenuItem
					disabled={!!deleteMonthDisabledReason}
					className="flex-col items-start gap-0.5"
					onSelect={onDeleteMonth}
				>
					<span className="flex items-center gap-2">
						<Trash2 className="size-4" />
						{t.deleteMonth.menu}
					</span>
					{deleteMonthDisabledReason && (
						<span className="text-xs font-normal text-muted-foreground">
							{deleteMonthDisabledReason}
						</span>
					)}
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	)

	return (
		<header className="flex flex-wrap items-center gap-2 lg:flex-nowrap lg:gap-3 lg:pb-2">
			<div className="flex w-full min-w-0 items-center gap-2 lg:w-76 lg:shrink lg:gap-1">
				{/* Phone: left of the month arrows */}
				{isPhone && monthMenu}
				<Button
					variant="outline"
					size="icon"
					className="size-10 shrink-0 rounded-[10px] shadow-none lg:size-9 order-2 lg:order-1"
					aria-label={t.previous.replace("{month}", monthLabel(prev))}
					onClick={() => select(prev)}
				>
					<ChevronLeft className="size-[18px] lg:size-4" />
				</Button>
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<Button
							ref={switcherRef}
							variant="ghost"
							className={`order-1 min-w-0 gap-1 px-0 lg:order-2 lg:mr-0 lg:flex-1 lg:gap-1.5 lg:px-1.5 ${state === "past" ? "" : "mr-auto"}`}
							aria-label={t.switcherLabel.replace("{month}", monthLabel(month))}
						>
							<span className="font-serif text-[22px] font-bold tracking-[-0.4px] lg:text-2xl">
								{monthLabel(month)}
							</span>
							<ChevronDown className="size-[18px] text-muted-foreground" />
						</Button>
					</DropdownMenuTrigger>
					<DropdownMenuContent align="start" className="max-h-80">
						{groups.length === 0 ? (
							<DropdownMenuLabel className="font-normal text-muted-foreground">
								{t.noOpenedMonths}
							</DropdownMenuLabel>
						) : (
							groups.map((group) => (
								<div key={group.year}>
									<DropdownMenuLabel>{group.year}</DropdownMenuLabel>
									{group.periods.map((period) => {
										const selected =
											period.year === month.year && period.month === month.month
										return (
											<DropdownMenuItem
												key={period.id}
												aria-current={selected ? "true" : undefined}
												className={selected ? "font-semibold" : undefined}
												onSelect={() =>
													select({ year: period.year, month: period.month })
												}
											>
												{monthLabel(period)}
											</DropdownMenuItem>
										)
									})}
								</div>
							))
						)}
					</DropdownMenuContent>
				</DropdownMenu>
				{/* Phone: beside the month name */}
				{state === "past" && (
					<PastMonthPill className="order-1 mr-auto lg:hidden" />
				)}
				<Button
					variant="outline"
					size="icon"
					className="size-10 shrink-0 rounded-[10px] shadow-none lg:size-9 order-3"
					disabled={!next}
					aria-label={
						next
							? t.next.replace("{month}", monthLabel(next))
							: t.next.replace(" {month}", "")
					}
					onClick={() => next && select(next)}
				>
					<ChevronRight className="size-[18px] lg:size-4" />
				</Button>
			</div>
			{/* Desktop: to the right of the whole switcher */}
			{state === "past" && <PastMonthPill className="hidden lg:flex" />}
			{!isPhone && (
				<div className="ml-auto flex items-center gap-2">
					{!isPhone && monthMenu}
					{canEdit && <AddMenu {...actions} />}
				</div>
			)}
		</header>
	)
}
