"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Eye, EyeOff, Loader2, Moon, Sun, Wallet } from "lucide-react"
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
import { cn } from "@/lib/utils"
import { useTheme } from "@/providers/theme-provider"

const t = translations.auth.login

const INVALID_CLASS = "border-danger"

function FieldError({ id, message }: { id: string; message?: string }) {
	if (!message) return null
	return (
		<p id={id} role="alert" className="text-sm text-danger">
			{message}
		</p>
	)
}

/** The sign-in screen: brand, email and password form, and the theme switch. No sign-up, no reset flow. */
export function LoginForm({ next }: { next?: string }) {
	const router = useRouter()
	const { theme, toggleTheme } = useTheme()
	const [formError, setFormError] = useState<string>()
	const [showPassword, setShowPassword] = useState(false)
	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting }
	} = useForm<LoginValues>({
		resolver: zodResolver(loginSchema),
		defaultValues: EMPTY_LOGIN
	})
	const isDark = theme === "dark"
	const ThemeIcon = isDark ? Sun : Moon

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
		<div className="flex w-full max-w-[420px] flex-col items-center gap-6">
			<div className="flex items-center gap-3">
				<span
					aria-hidden="true"
					className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground"
				>
					<Wallet className="size-6" />
				</span>
				<span className="text-2xl font-bold tracking-tight text-foreground">
					{translations.common.appName}
				</span>
			</div>

			<div className="w-full rounded-xl border border-border bg-card p-8 shadow-sm">
				<h1 className="text-2xl font-bold tracking-tight text-foreground">
					{t.title}
				</h1>
				<p className="pt-1.5 pb-6 text-sm text-muted-foreground">
					{t.description}
				</p>

				<form onSubmit={submit} noValidate className="flex flex-col gap-5">
					<FormField id="login-email" label={t.email}>
						<Input
							id="login-email"
							type="email"
							autoComplete="username"
							autoFocus
							placeholder={t.emailPlaceholder}
							aria-invalid={!!errors.email}
							aria-describedby={errors.email ? "login-email-error" : undefined}
							className={cn("h-11", errors.email && INVALID_CLASS)}
							{...register("email")}
						/>
						<FieldError
							id="login-email-error"
							message={errors.email?.message}
						/>
					</FormField>

					<FormField id="login-password" label={t.password}>
						<div className="relative">
							<Input
								id="login-password"
								type={showPassword ? "text" : "password"}
								autoComplete="current-password"
								aria-invalid={!!errors.password}
								aria-describedby={
									errors.password ? "login-password-error" : undefined
								}
								className={cn("h-11 pr-11", errors.password && INVALID_CLASS)}
								{...register("password")}
							/>
							<button
								type="button"
								onClick={() => setShowPassword((shown) => !shown)}
								aria-label={showPassword ? t.hidePassword : t.showPassword}
								aria-pressed={showPassword}
								className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-r-lg text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
							>
								{showPassword ? (
									<EyeOff className="size-[18px]" aria-hidden="true" />
								) : (
									<Eye className="size-[18px]" aria-hidden="true" />
								)}
							</button>
						</div>
						<FieldError
							id="login-password-error"
							message={errors.password?.message}
						/>
					</FormField>

					{formError && (
						<p role="alert" className="text-sm text-danger">
							{formError}
						</p>
					)}

					<Button
						type="submit"
						size="lg"
						className="h-11"
						disabled={isSubmitting}
					>
						{isSubmitting && (
							<Loader2
								className="mr-2 size-4 animate-spin"
								aria-hidden="true"
							/>
						)}
						{isSubmitting ? t.submitting : t.submit}
					</Button>
				</form>

				<p className="pt-5 text-center text-sm text-muted-foreground">
					{t.forgotHint}
				</p>
			</div>

			<button
				type="button"
				onClick={toggleTheme}
				className="flex h-10 cursor-pointer items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
			>
				<ThemeIcon className="size-[18px]" aria-hidden="true" />
				{isDark
					? translations.theme.switchToLight
					: translations.theme.switchToDark}
			</button>
		</div>
	)
}
