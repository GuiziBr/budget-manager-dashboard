"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { MONTH_PATH } from "@/lib/navigation"

/** What `?add=` asks the Month screen to open. Only the recurring form for now. */
export type AddTarget = "recurring"

/** `?add=` as a target: anything else is no request. */
export function parseAddTarget(value: string | null): AddTarget | null {
	return value === "recurring" ? value : null
}

/**
 * The `?add=recurring` request from the Recurring screen's Add button. The screen acts
 * on it once and calls `clear`, which drops it from the address in place (no history
 * entry), so Back and a refresh don't reopen the form.
 */
export function useMonthAddParam() {
	const router = useRouter()
	const searchParams = useSearchParams()

	return {
		target: parseAddTarget(searchParams.get("add")),
		clear: () => {
			const params = new URLSearchParams(searchParams.toString())
			params.delete("add")
			const query = params.toString()
			router.replace(query ? `${MONTH_PATH}?${query}` : MONTH_PATH, {
				scroll: false
			})
		}
	}
}
