"use client"

import { ChangePasswordDialog } from "./ChangePasswordDialog"
import { SessionsDialog } from "./SessionsDialog"

export type AccountDialog = "changePassword" | "sessions"

/** The two account dialogs, driven by one piece of state held by whoever shows the menu. */
export function AccountDialogs({
	open,
	onClose
}: {
	open: AccountDialog | null
	onClose: () => void
}) {
	return (
		<>
			<ChangePasswordDialog
				open={open === "changePassword"}
				onOpenChange={(next) => !next && onClose()}
			/>
			<SessionsDialog
				open={open === "sessions"}
				onOpenChange={(next) => !next && onClose()}
			/>
		</>
	)
}
