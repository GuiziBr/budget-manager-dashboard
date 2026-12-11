import { describe, expect, it } from "vitest"
import { changePasswordSchema, loginSchema } from "./auth-form"

const messages = (result: {
	success: boolean
	error?: { issues: { message: string }[] }
}) => result.error?.issues.map((issue) => issue.message) ?? []

describe("loginSchema", () => {
	it("accepts an email and a password, trimming the email", () => {
		const result = loginSchema.safeParse({
			email: "  dev@example.com ",
			password: "x"
		})
		expect(result.success).toBe(true)
		expect(result.data?.email).toBe("dev@example.com")
	})

	it("asks for both fields", () => {
		expect(
			messages(loginSchema.safeParse({ email: "", password: "" }))
		).toEqual(["Enter your email.", "Enter your password."])
	})

	it("rejects a malformed email", () => {
		expect(
			messages(loginSchema.safeParse({ email: "nope", password: "x" }))
		).toEqual(["Enter a valid email."])
	})
})

describe("changePasswordSchema", () => {
	const valid = {
		currentPassword: "old-password",
		newPassword: "new-password-1",
		confirmPassword: "new-password-1"
	}

	it("accepts a valid change", () => {
		expect(changePasswordSchema.safeParse(valid).success).toBe(true)
	})

	it("requires the current password", () => {
		expect(
			messages(
				changePasswordSchema.safeParse({ ...valid, currentPassword: "" })
			)
		).toContain("Enter your current password.")
	})

	it("holds the new password to 8 to 128 characters", () => {
		const short = changePasswordSchema.safeParse({
			...valid,
			newPassword: "short",
			confirmPassword: "short"
		})
		expect(messages(short)).toContain("Use at least 8 characters.")

		const long = "a".repeat(129)
		const tooLong = changePasswordSchema.safeParse({
			...valid,
			newPassword: long,
			confirmPassword: long
		})
		expect(messages(tooLong)).toContain("Use at most 128 characters.")

		const max = "a".repeat(128)
		expect(
			changePasswordSchema.safeParse({
				...valid,
				newPassword: max,
				confirmPassword: max
			}).success
		).toBe(true)
	})

	it("requires the confirmation to match", () => {
		const result = changePasswordSchema.safeParse({
			...valid,
			confirmPassword: "different"
		})
		expect(messages(result)).toEqual(["The passwords don't match."])
	})

	it("rejects reusing the current password", () => {
		const result = changePasswordSchema.safeParse({
			currentPassword: "same-password",
			newPassword: "same-password",
			confirmPassword: "same-password"
		})
		expect(messages(result)).toEqual([
			"Choose a password different from the current one."
		])
	})
})
