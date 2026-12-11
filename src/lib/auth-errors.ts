import { translations } from "@/constants/translations"

const { errors } = translations.auth

/** The error Better Auth's client returns next to `data`. */
export interface AuthClientError {
	code?: string
	message?: string
	status?: number
}

export type AuthErrorKind =
	| "invalidCredentials"
	| "tooManyAttempts"
	| "wrongCurrentPassword"
	| "weakPassword"
	| "sessionExpired"
	| "generic"

export interface DescribedAuthError {
	kind: AuthErrorKind
	message: string
}

const WEAK_PASSWORD_CODES = new Set([
	"PASSWORD_TOO_SHORT",
	"PASSWORD_TOO_LONG",
	"INVALID_PASSWORD_LENGTH"
])

/**
 * What a sign-in or change-password failure says. Sign-in never tells which of the email
 * and the password was wrong; a wrong current password is not an expired session.
 */
export function describeAuthError(
	error: AuthClientError | null | undefined
): DescribedAuthError {
	const status = error?.status
	const code = error?.code

	if (code === "INVALID_EMAIL_OR_PASSWORD") {
		return { kind: "invalidCredentials", message: errors.invalidCredentials }
	}
	if (code === "INVALID_PASSWORD") {
		return {
			kind: "wrongCurrentPassword",
			message: errors.wrongCurrentPassword
		}
	}
	if (status === 429) {
		return { kind: "tooManyAttempts", message: errors.tooManyAttempts }
	}
	if (code && WEAK_PASSWORD_CODES.has(code)) {
		return { kind: "weakPassword", message: errors.weakPassword }
	}
	if (status === 401) {
		return { kind: "sessionExpired", message: errors.sessionExpired }
	}
	return { kind: "generic", message: errors.generic }
}
