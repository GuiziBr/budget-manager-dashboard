import { z } from "zod"
import { translations } from "@/constants/translations"

const { login, changePassword } = translations.auth

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128

export const loginSchema = z.object({
	email: z
		.string()
		.trim()
		.min(1, login.emailRequired)
		.pipe(z.email(login.emailInvalid)),
	password: z.string().min(1, login.passwordRequired)
})

export type LoginValues = z.infer<typeof loginSchema>

export const EMPTY_LOGIN: LoginValues = { email: "", password: "" }

export const changePasswordSchema = z
	.object({
		currentPassword: z.string().min(1, changePassword.currentRequired),
		newPassword: z
			.string()
			.min(PASSWORD_MIN_LENGTH, changePassword.newTooShort)
			.max(PASSWORD_MAX_LENGTH, changePassword.newTooLong),
		confirmPassword: z.string()
	})
	.refine((values) => values.newPassword === values.confirmPassword, {
		path: ["confirmPassword"],
		message: changePassword.confirmMismatch
	})
	.refine((values) => values.newPassword !== values.currentPassword, {
		path: ["newPassword"],
		message: changePassword.sameAsCurrent
	})

export type ChangePasswordValues = z.infer<typeof changePasswordSchema>

export const EMPTY_CHANGE_PASSWORD: ChangePasswordValues = {
	currentPassword: "",
	newPassword: "",
	confirmPassword: ""
}
