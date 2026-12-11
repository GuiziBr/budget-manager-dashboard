"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2, Wallet } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { Button } from "@/components/ui/button"
import { FormField } from "@/components/ui/form-field"
import { Input } from "@/components/ui/input"
import { translations } from "@/constants/translations"
import { authClient } from "@/lib/auth-client"
import { describeAuthError } from "@/lib/auth-errors"
import { EMPTY_LOGIN, type LoginValues, loginSchema } from "@/lib/auth-form"
import { safeNextPath } from "@/lib/auth-redirect"

const t = translations.auth.login

/** Email and password sign-in. There is no sign-up and no password reset here. */
export function LoginForm({ next }: { next?: string }) {
	const router = useRouter()
	const [formError, setFormError] = useState<string>()
	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting }
	} = useForm<LoginValues>({
		resolver: zodResolver(loginSchema),
		defaultValues: EMPTY_LOGIN
	})

	const submit = handleSubmit(async ({ email, password }) => {
		setFormError(undefined)
		try {
			const { error } = await authClient.signIn.email({ email, password })
			if (error) {
				setFormError(describeAuthError(error).message)
				return
			}
		} catch {
			setFormError(translations.auth.errors.generic)
			return
		}

		// The response also carries a token; the cookie is the session, so it is ignored
		router.replace(safeNextPath(next))
		// The server layouts must see the new session
		router.refresh()
	})

	return (
		<div className="w-full max-w-sm rounded-xl border border-border bg-card p-6 shadow-sm">
			<div className="flex items-center gap-2.5 pb-5">
				<span
					aria-hidden="true"
					className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground"
				>
					<Wallet className="size-[18px]" />
				</span>
				<span className="text-[17px] font-bold tracking-tight">
					{translations.common.appName}
				</span>
			</div>

			<h1 className="text-lg font-semibold text-foreground">{t.title}</h1>
			<p className="pt-1 pb-5 text-sm text-muted-foreground">{t.description}</p>

			<form onSubmit={submit} noValidate className="flex flex-col gap-4">
				<FormField id="login-email" label={t.email}>
					<Input
						id="login-email"
						type="email"
						autoComplete="username"
						autoFocus
						aria-invalid={!!errors.email}
						error={errors.email?.message}
						{...register("email")}
					/>
				</FormField>

				<FormField id="login-password" label={t.password}>
					<Input
						id="login-password"
						type="password"
						autoComplete="current-password"
						aria-invalid={!!errors.password}
						error={errors.password?.message}
						{...register("password")}
					/>
				</FormField>

				{formError && (
					<p role="alert" className="text-sm text-danger">
						{formError}
					</p>
				)}

				<Button type="submit" size="lg" disabled={isSubmitting}>
					{isSubmitting && (
						<Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
					)}
					{isSubmitting ? t.submitting : t.submit}
				</Button>
			</form>

			<p className="pt-4 text-center text-sm text-muted-foreground">
				{t.forgotHint}
			</p>
		</div>
	)
}
