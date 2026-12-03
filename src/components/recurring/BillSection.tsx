"use client"

import { Ban, type LucideIcon, Repeat } from "lucide-react"
import {
	CollapseHeader,
	CollapsibleBody
} from "@/components/month/CollapsibleSection"
import { translations } from "@/constants/translations"
import { usePersistedBoolean } from "@/hooks/use-persisted-boolean"
import type { BillRow } from "@/lib/recurring-rows"
import { BillList } from "./BillList"
import type { BillActions } from "./BillRowMenu"

export const RECURRING_ACTIVE_COLLAPSED_KEY = "recurring.active.collapsed"
export const RECURRING_CANCELLED_COLLAPSED_KEY = "recurring.cancelled.collapsed"

const t = translations.recurring.sections
const count = translations.recurring.billCount

const card = "overflow-hidden rounded-xl border border-border bg-card"
const title = "font-semibold text-foreground text-xl"

function BillSection({
	rows,
	label,
	icon: Icon,
	storageKey,
	defaultCollapsed,
	bodyId,
	...actions
}: BillActions & {
	rows: BillRow[]
	label: string
	icon: LucideIcon
	storageKey: string
	defaultCollapsed: boolean
	bodyId: string
}) {
	const [collapsed, setCollapsed] = usePersistedBoolean(
		storageKey,
		defaultCollapsed
	)
	return (
		<section aria-label={label} className={card}>
			<CollapseHeader
				collapsed={collapsed}
				controls={bodyId}
				onToggle={() => setCollapsed(!collapsed)}
				className="px-5 py-4"
			>
				<Icon
					aria-hidden="true"
					className="size-5 shrink-0 text-muted-foreground"
				/>
				<span className={title}>{label}</span>
				{collapsed && (
					<span className={`${title} text-muted-foreground`}>
						<span aria-hidden="true">· </span>
						{(rows.length === 1 ? count.one : count.other).replace(
							"{n}",
							String(rows.length)
						)}
					</span>
				)}
			</CollapseHeader>
			<CollapsibleBody id={bodyId} collapsed={collapsed}>
				<BillList rows={rows} label={label} {...actions} />
			</CollapsibleBody>
		</section>
	)
}

/** Open by default, remembered on this device. */
export function ActiveSection(props: BillActions & { rows: BillRow[] }) {
	return (
		<BillSection
			{...props}
			label={t.active}
			icon={Repeat}
			storageKey={RECURRING_ACTIVE_COLLAPSED_KEY}
			defaultCollapsed={false}
			bodyId="recurring-active-body"
		/>
	)
}

/** Collapsed by default, remembered on this device. Not rendered when empty. */
export function CancelledSection(props: BillActions & { rows: BillRow[] }) {
	if (props.rows.length === 0) return null
	return (
		<BillSection
			{...props}
			label={t.cancelled}
			icon={Ban}
			storageKey={RECURRING_CANCELLED_COLLAPSED_KEY}
			defaultCollapsed
			bodyId="recurring-cancelled-body"
		/>
	)
}
