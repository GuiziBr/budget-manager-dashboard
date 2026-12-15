"use client"

import { Loader2, Monitor } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle
} from "@/components/ui/dialog"
import { translations } from "@/constants/translations"
import {
	useAuthSessions,
	useRevokeOtherSessions,
	useRevokeSession
} from "@/hooks/use-auth-sessions"
import { describeDevice } from "@/lib/auth-session"
import { formatFullDate } from "@/lib/format-date"

const t = translations.auth.sessions

interface SessionsDialogProps {
	open: boolean
	onOpenChange: (open: boolean) => void
	onCloseAutoFocus?: (event: Event) => void
}

/** The devices signed in to the account, with sign-out for one or for all the others. */
export function SessionsDialog({
	open,
	onOpenChange,
	onCloseAutoFocus
}: SessionsDialogProps) {
	const { data, isPending, isError, refetch } = useAuthSessions(open)
	const revoke = useRevokeSession()
	const revokeOthers = useRevokeOtherSessions()
	const busy = revoke.isPending || revokeOthers.isPending
	const others = data?.sessions.filter((s) => s.id !== data.currentId) ?? []

	const signOutDevice = (token: string) =>
		revoke.mutate(token, {
			onSuccess: () => toast.success(t.revoked),
			onError: () => toast.error(t.revokeFailed)
		})

	const signOutOthers = () =>
		revokeOthers.mutate(undefined, {
			onSuccess: () => toast.success(t.revokedOthers),
			onError: () => toast.error(t.revokeFailed)
		})

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent
				className="sm:max-w-[480px]"
				onCloseAutoFocus={onCloseAutoFocus}
			>
				<DialogHeader>
					<DialogTitle>{t.title}</DialogTitle>
					<DialogDescription>{t.description}</DialogDescription>
				</DialogHeader>

				{isPending && (
					<div className="flex justify-center py-6">
						<Loader2
							className="size-5 animate-spin text-muted-foreground"
							aria-label={t.loading}
						/>
					</div>
				)}

				{isError && (
					<div className="flex flex-col items-start gap-3">
						<p role="alert" className="text-sm text-danger">
							{t.loadFailed}
						</p>
						<Button variant="outline" onClick={() => refetch()}>
							{translations.errorBoundary.retry}
						</Button>
					</div>
				)}

				{data && data.sessions.length === 0 && (
					<p className="text-sm text-muted-foreground">{t.empty}</p>
				)}

				{data && data.sessions.length > 0 && (
					<ul className="flex max-h-[50vh] flex-col gap-2 overflow-y-auto">
						{data.sessions.map((session) => {
							const isCurrent = session.id === data.currentId
							return (
								<li
									key={session.id}
									className="flex items-center gap-3 rounded-lg border border-border bg-card p-3"
								>
									<Monitor
										className="size-5 shrink-0 text-muted-foreground"
										aria-hidden="true"
									/>
									<div className="min-w-0 flex-1">
										<p className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
											{describeDevice(session.userAgent) || t.unknownDevice}
											{isCurrent && (
												<Badge variant="primary">{t.current}</Badge>
											)}
										</p>
										<p className="truncate text-xs text-muted-foreground">
											{t.signedInAt.replace(
												"{date}",
												formatFullDate(
													new Date(session.createdAt).toISOString()
												) ?? ""
											)}
											{session.ipAddress ? ` · ${session.ipAddress}` : ""}
										</p>
									</div>
									{!isCurrent && (
										<Button
											variant="outline"
											size="sm"
											disabled={busy}
											onClick={() => signOutDevice(session.token)}
										>
											{t.revoke}
										</Button>
									)}
								</li>
							)
						})}
					</ul>
				)}

				{others.length > 0 && (
					<Button variant="outline" disabled={busy} onClick={signOutOthers}>
						{t.revokeOthers}
					</Button>
				)}
			</DialogContent>
		</Dialog>
	)
}
