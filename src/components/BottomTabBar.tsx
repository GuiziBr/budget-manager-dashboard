"use client"

import {
	Ellipsis,
	KeyRound,
	LogOut,
	MonitorSmartphone,
	Moon,
	Sun
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
	SheetTrigger
} from "@/components/ui/sheet"
import { translations } from "@/constants/translations"
import { useSignOut } from "@/hooks/use-sign-out"
import {
	getMobileTabItems,
	getMoreNavItems,
	isMoreTabActive,
	isNavItemActive,
	isNavItemWithinActive,
	type NavItem
} from "@/lib/navigation"
import { cn } from "@/lib/utils"
import { useCurrentUser } from "@/providers/session-provider"
import { useTheme } from "@/providers/theme-provider"
import { AccountDialog, AccountDialogs } from "./AccountDialogs"
import { UserAvatar } from "./UserAvatar"

const TAB_CLASS =
	"flex min-h-11 flex-col items-center justify-center gap-1 rounded-lg text-[11px] no-underline outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"

const ROW_CLASS =
	"flex h-12 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-base font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"

const tabClass = (isActive: boolean) =>
	cn(
		TAB_CLASS,
		isActive
			? "font-semibold text-primary-text"
			: "font-medium text-muted-foreground"
	)

function SheetLink({
	item,
	isActive,
	onNavigate
}: {
	item: NavItem
	isActive: boolean
	onNavigate: () => void
}) {
	const Icon = item.icon
	return (
		<Link
			href={item.href}
			onClick={onNavigate}
			aria-current={isActive ? "page" : undefined}
			className={cn(
				"flex h-12 items-center gap-3 rounded-lg px-3 text-base font-medium no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring",
				isActive
					? "bg-primary-soft font-semibold text-primary-text"
					: "text-foreground"
			)}
		>
			<Icon className="size-5 shrink-0" aria-hidden="true" />
			{item.label}
		</Link>
	)
}

export function BottomTabBar({ className }: { className?: string }) {
	const pathname = usePathname()
	const { theme, toggleTheme } = useTheme()
	const isDark = theme === "dark"
	const [isMoreOpen, setIsMoreOpen] = useState(false)
	const { user, isAdmin } = useCurrentUser()
	const signOut = useSignOut()
	const [accountDialog, setAccountDialog] = useState<AccountDialog | null>(null)
	const moreButtonRef = useRef<HTMLButtonElement>(null)
	const tabItems = getMobileTabItems(isAdmin)
	const moreItems = getMoreNavItems(isAdmin)
	const isMoreActive = isMoreTabActive(pathname, isAdmin)

	useEffect(() => {
		setIsMoreOpen(false)
	}, [pathname])

	const closeSheet = () => setIsMoreOpen(false)

	const openAccountDialog = (dialog: AccountDialog) => {
		closeSheet()
		setAccountDialog(dialog)
	}

	const handleSignOut = () => {
		closeSheet()
		signOut().catch(() => toast.error(translations.auth.errors.generic))
	}

	return (
		<nav
			aria-label={translations.navigation.tabBarLabel}
			className={cn(
				"fixed inset-x-0 bottom-0 z-40 grid grid-flow-col auto-cols-fr gap-1 border-t border-border bg-card px-3 pt-2.5 pb-[max(env(safe-area-inset-bottom),0.75rem)]",
				className
			)}
		>
			{tabItems.map((item) => {
				const Icon = item.icon
				const isActive = isNavItemWithinActive(pathname, item.href)
				return (
					<Link
						key={item.href}
						href={item.href}
						aria-current={isActive ? "page" : undefined}
						className={tabClass(isActive)}
					>
						<Icon className="size-[22px]" aria-hidden="true" />
						{item.label}
					</Link>
				)
			})}

			<Sheet open={isMoreOpen} onOpenChange={setIsMoreOpen}>
				<SheetTrigger asChild>
					<button
						type="button"
						ref={moreButtonRef}
						data-active={isMoreActive}
						className={cn(tabClass(isMoreActive), "cursor-pointer")}
					>
						<Ellipsis className="size-[22px]" aria-hidden="true" />
						{translations.navigation.tabs.more}
					</button>
				</SheetTrigger>
				<SheetContent
					side="bottom"
					aria-describedby={undefined}
					className="max-h-[85vh] gap-0 overflow-y-auto rounded-t-2xl bg-card px-3 pb-[max(env(safe-area-inset-bottom),1rem)]"
				>
					<SheetHeader className="px-3">
						<SheetTitle>{translations.navigation.tabs.more}</SheetTitle>
					</SheetHeader>

					{moreItems.length > 0 && (
						<ul className="space-y-1">
							{moreItems.map((item) => (
								<li key={item.href}>
									<SheetLink
										item={item}
										isActive={isNavItemActive(pathname, item.href)}
										onNavigate={closeSheet}
									/>
								</li>
							))}
						</ul>
					)}

					<div className="mt-3 border-t border-border pt-3">
						<p className="flex items-center gap-3 px-3 pb-2 text-sm text-muted-foreground">
							<UserAvatar user={user} />
							<span className="truncate">{user.name || user.email}</span>
						</p>
						<button
							type="button"
							onClick={() => openAccountDialog("changePassword")}
							className={ROW_CLASS}
						>
							<KeyRound className="size-5 shrink-0" aria-hidden="true" />
							{translations.auth.userMenu.changePassword}
						</button>
						<button
							type="button"
							onClick={() => openAccountDialog("sessions")}
							className={ROW_CLASS}
						>
							<MonitorSmartphone
								className="size-5 shrink-0"
								aria-hidden="true"
							/>
							{translations.auth.userMenu.sessions}
						</button>
						<button type="button" onClick={handleSignOut} className={ROW_CLASS}>
							<LogOut className="size-5 shrink-0" aria-hidden="true" />
							{translations.auth.userMenu.signOut}
						</button>
					</div>

					<div className="mt-3 border-t border-border pt-3">
						{/* Stays open on tap so the change is visible right away */}
						<button type="button" onClick={toggleTheme} className={ROW_CLASS}>
							{isDark ? (
								<Sun className="size-5 shrink-0" aria-hidden="true" />
							) : (
								<Moon className="size-5 shrink-0" aria-hidden="true" />
							)}
							{isDark
								? translations.theme.switchToLight
								: translations.theme.switchToDark}
						</button>
					</div>
				</SheetContent>
			</Sheet>

			<AccountDialogs
				open={accountDialog}
				onClose={() => setAccountDialog(null)}
				returnFocusRef={moreButtonRef}
			/>
		</nav>
	)
}
