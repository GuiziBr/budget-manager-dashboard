"use client"

import {
	ChevronsUpDown,
	KeyRound,
	LogOut,
	MonitorSmartphone
} from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import { translations } from "@/constants/translations"
import { useSignOut } from "@/hooks/use-sign-out"
import { useCurrentUser } from "@/providers/session-provider"
import { type AccountDialog, AccountDialogs } from "./AccountDialogs"

const t = translations.auth.userMenu

/** Sidebar footer: who is signed in, with Change password, Active sessions and Sign out. */
export function UserMenu() {
	const { user } = useCurrentUser()
	const signOut = useSignOut()
	const [dialog, setDialog] = useState<AccountDialog | null>(null)

	const handleSignOut = () =>
		signOut().catch(() => toast.error(translations.auth.errors.generic))

	return (
		<>
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<button
						type="button"
						aria-label={t.label}
						className="flex h-12 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-left outline-none transition-colors hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring"
					>
						<span
							aria-hidden="true"
							className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary-text"
						>
							{(user.name || user.email).charAt(0).toUpperCase()}
						</span>
						<span className="min-w-0 flex-1">
							<span className="block truncate text-sm font-medium text-sidebar-foreground">
								{user.name || user.email}
							</span>
							{user.name && (
								<span className="block truncate text-xs text-muted-foreground">
									{user.email}
								</span>
							)}
						</span>
						<ChevronsUpDown
							className="size-4 shrink-0 text-muted-foreground"
							aria-hidden="true"
						/>
					</button>
				</DropdownMenuTrigger>
				<DropdownMenuContent side="top" align="start" className="w-56">
					<DropdownMenuItem onSelect={() => setDialog("changePassword")}>
						<KeyRound aria-hidden="true" />
						{t.changePassword}
					</DropdownMenuItem>
					<DropdownMenuItem onSelect={() => setDialog("sessions")}>
						<MonitorSmartphone aria-hidden="true" />
						{t.sessions}
					</DropdownMenuItem>
					<DropdownMenuSeparator />
					<DropdownMenuItem onSelect={handleSignOut}>
						<LogOut aria-hidden="true" />
						{t.signOut}
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>

			<AccountDialogs open={dialog} onClose={() => setDialog(null)} />
		</>
	)
}
