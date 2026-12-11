"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "@tanstack/react-query"
import { Loader2 } from "lucide-react"
import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from "@/components/ui/dialog"
import { FormField } from "@/components/ui/form-field"
import { Input } from "@/components/ui/input"
import { translations } from "@/constants/translations"
import { authClient } from "@/lib/auth-client"
import { type AuthClientError, describeAuthError } from "@/lib/auth-errors"
import {
	type ChangePasswordValues,
	changePasswordSchema,
	EMPTY_CHANGE_PASSWORD
} from "@/lib/auth-form"
import { unwrapAuth } from "@/lib/auth-session"

const t = translations.auth.changePassword

interface ChangePasswordDialogProps {
	open: boolean
	onOpenChange: (open: boolean) => void
}

export function ChangePasswordDialog({
	open,
	onOpenChange
}: ChangePasswordDialogProps) {
	const [formError, setFormError] = useState<string>()
	const {
		register,
		handleSubmit,
		reset,
		setError,
		formState: { errors, isSubmitting }
	} = useForm<ChangePasswordValues>({
		resolver: zodResolver(changePasswordSchema),
		defaultValues: EMPTY_CHANGE_PASSWORD
	})

	// A fresh form every time the dialog opens, never with a password left in it
	useEffect(() => {
		if (open) {
			reset(EMPTY_CHANGE_PASSWORD)
			setFormError(undefined)
		}
	}, [open, reset])

	// A mutation, so a 401 (session gone) reaches the global expiry handler
	const changePassword = useMutation({
		mutationFn: async ({
			currentPassword,
			newPassword
		}: ChangePasswordValues) =>
			unwrapAuth(
				await authClient.changePassword({
					currentPassword,
					newPassword,
					// Always: a changed password must end the sessions on other devices
					revokeOtherSessions: true
				})
			)
	})

	const submit = handleSubmit(async (values) => {
		setFormError(undefined)
		try {
			await changePassword.mutateAsync(values)
		} catch (error) {
			const described = describeAuthError(error as AuthClientError)
			if (described.kind === "wrongCurrentPassword") {
				setError("currentPassword", { message: described.message })
			}
			setFormError(described.message)
			return
		}

		toast.success(t.success)
		onOpenChange(false)
	})

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => !isSubmitting && onOpenChange(next)}
		>
			<DialogContent className="sm:max-w-[425px]">
				<DialogHeader>
					<DialogTitle>{t.title}</DialogTitle>
					<DialogDescription>{t.description}</DialogDescription>
				</DialogHeader>

				<form onSubmit={submit} noValidate className="flex flex-col gap-4">
					<FormField id="cp-current" label={t.currentPassword}>
						<Input
							id="cp-current"
							type="password"
							autoComplete="current-password"
							aria-invalid={!!errors.currentPassword}
							error={errors.currentPassword?.message}
							{...register("currentPassword")}
						/>
					</FormField>
					<FormField id="cp-new" label={t.newPassword}>
						<Input
							id="cp-new"
							type="password"
							autoComplete="new-password"
							aria-invalid={!!errors.newPassword}
							error={errors.newPassword?.message}
							{...register("newPassword")}
						/>
					</FormField>
					<FormField id="cp-confirm" label={t.confirmPassword}>
						<Input
							id="cp-confirm"
							type="password"
							autoComplete="new-password"
							aria-invalid={!!errors.confirmPassword}
							error={errors.confirmPassword?.message}
							{...register("confirmPassword")}
						/>
					</FormField>

					{formError && (
						<p role="alert" className="text-sm text-danger">
							{formError}
						</p>
					)}

					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => onOpenChange(false)}
							disabled={isSubmitting}
						>
							{translations.common.cancel}
						</Button>
						<Button type="submit" disabled={isSubmitting}>
							{isSubmitting && (
								<Loader2
									className="mr-2 size-4 animate-spin"
									aria-hidden="true"
								/>
							)}
							{isSubmitting ? t.submitting : t.submit}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}
