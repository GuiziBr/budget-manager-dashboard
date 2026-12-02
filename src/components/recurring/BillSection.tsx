"use client"

import {
	CollapseHeader,
	CollapsibleBody
} from "@/components/month/CollapsibleSection"
import { translations } from "@/constants/translations"
import { usePersistedBoolean } from "@/hooks/use-persisted-boolean"
import type { BillRow } from "@/lib/recurring-rows"
import { BillList } from "./BillList"
import type { BillActions } from "./BillRowMenu"

export const RECURRING_CANCELLED_COLLAPSED_KEY = "recurring.cancelled.collapsed"

const t = translations.recurring.sections

const card = "overflow-hidden rounded-xl border border-border bg-card"
const title = "font-semibold text-foreground text-xl"

export function ActiveSection({
	rows,
	...actions
}: BillActions & { rows: BillRow[] }) {
	return (
		<section aria-label={t.active} className={card}>
			<h2 className={`${title} px-5 pt-5 pb-3`}>
				{t.active} <span className="text-muted-foreground">{rows.length}</span>
			</h2>
			<BillList rows={rows} label={t.active} {...actions} />
		</section>
	)
}

/** Collapsed by default, remembered on this device. Not rendered when empty. */
export function CancelledSection({
	rows,
	...actions
}: BillActions & { rows: BillRow[] }) {
	const [collapsed, setCollapsed] = usePersistedBoolean(
		RECURRING_CANCELLED_COLLAPSED_KEY,
		true
	)
	if (rows.length === 0) return null
	const bodyId = "recurring-cancelled-body"
	return (
		<section aria-label={t.cancelled} className={card}>
			<CollapseHeader
				collapsed={collapsed}
				controls={bodyId}
				onToggle={() => setCollapsed(!collapsed)}
				className="px-5 py-4"
			>
				<span className={title}>
					{t.cancelled}{" "}
					<span className="text-muted-foreground">{rows.length}</span>
				</span>
			</CollapseHeader>
			<CollapsibleBody id={bodyId} collapsed={collapsed}>
				<BillList rows={rows} label={t.cancelled} {...actions} />
			</CollapsibleBody>
		</section>
	)
}
