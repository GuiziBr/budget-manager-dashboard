"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "@tanstack/react-query"
import { Loader2 } from "lucide-react"
import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { FieldError } from "@/components/FieldError"
import { PasswordInput } from "@/components/PasswordInput"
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
	onCloseAutoFocus?: (event: Event) => void
}

export function ChangePasswordDialog({
	open,
	onOpenChange,
	onCloseAutoFocus
}: ChangePasswordDialogProps) {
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
		try {
			await changePassword.mutateAsync(values)
		} catch (error) {
			const described = describeAuthError(error as AuthClientError)
			if (described.kind === "wrongCurrentPassword") {
				setError("currentPassword", { message: described.message })
			}
			toast.error(described.message)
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
			<DialogContent
				className="sm:max-w-[425px]"
				onCloseAutoFocus={onCloseAutoFocus}
			>
				<DialogHeader>
					<DialogTitle>{t.title}</DialogTitle>
					<DialogDescription>{t.description}</DialogDescription>
				</DialogHeader>

				<form onSubmit={submit} noValidate className="flex flex-col gap-2">
					<FormField id="cp-current" label={t.currentPassword}>
						<PasswordInput
							id="cp-current"
							autoComplete="current-password"
							invalid={!!errors.currentPassword}
							aria-describedby={
								errors.currentPassword ? "cp-current-error" : undefined
							}
							{...register("currentPassword")}
						/>
						<FieldError
							id="cp-current-error"
							message={errors.currentPassword?.message}
						/>
					</FormField>
					<FormField id="cp-new" label={t.newPassword}>
						<PasswordInput
							id="cp-new"
							autoComplete="new-password"
							invalid={!!errors.newPassword}
							aria-describedby={errors.newPassword ? "cp-new-error" : undefined}
							{...register("newPassword")}
						/>
						<FieldError
							id="cp-new-error"
							message={errors.newPassword?.message}
						/>
					</FormField>
					<FormField id="cp-confirm" label={t.confirmPassword}>
						<PasswordInput
							id="cp-confirm"
							autoComplete="new-password"
							invalid={!!errors.confirmPassword}
							aria-describedby={
								errors.confirmPassword ? "cp-confirm-error" : undefined
							}
							{...register("confirmPassword")}
						/>
						<FieldError
							id="cp-confirm-error"
							message={errors.confirmPassword?.message}
						/>
					</FormField>

					<DialogFooter className="pt-2">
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
