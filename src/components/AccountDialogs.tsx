"use client"

import type { RefObject } from "react"
import { ChangePasswordDialog } from "./ChangePasswordDialog"
import { SessionsDialog } from "./SessionsDialog"

export type AccountDialog = "changePassword" | "sessions"

/**
 * These dialogs open from a menu item, not from a trigger of their own, so Radix has no
 * element to give focus back to. Return it to the button that opened the menu.
 */
export function returnFocusTo(ref?: RefObject<HTMLElement | null>) {
	return (event: Event) => {
		if (!ref) return
		event.preventDefault()
		ref.current?.focus()
	}
}

/** The two account dialogs, driven by one piece of state held by whoever shows the menu. */
export function AccountDialogs({
	open,
	onClose,
	returnFocusRef
}: {
	open: AccountDialog | null
	onClose: () => void
	/** The Account or More button, focused again when a dialog closes. */
	returnFocusRef?: RefObject<HTMLElement | null>
}) {
	return (
		<>
			<ChangePasswordDialog
				open={open === "changePassword"}
				onOpenChange={(next) => !next && onClose()}
				onCloseAutoFocus={returnFocusTo(returnFocusRef)}
			/>
			<SessionsDialog
				open={open === "sessions"}
				onOpenChange={(next) => !next && onClose()}
				onCloseAutoFocus={returnFocusTo(returnFocusRef)}
			/>
		</>
	)
}
