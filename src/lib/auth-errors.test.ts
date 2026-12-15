import { describe, expect, it } from "vitest"
import { describeAuthError } from "./auth-errors"

describe("describeAuthError", () => {
	it("gives one generic message for bad credentials", () => {
		expect(
			describeAuthError({ code: "INVALID_EMAIL_OR_PASSWORD", status: 401 })
		).toEqual({
			kind: "invalidCredentials",
			message: "Invalid email or password."
		})
	})

	it("treats a wrong current password as a field error, not an expired session", () => {
		expect(
			describeAuthError({ code: "INVALID_PASSWORD", status: 400 }).kind
		).toBe("wrongCurrentPassword")
	})

	it("asks the user to wait on 429", () => {
		expect(describeAuthError({ status: 429 }).kind).toBe("tooManyAttempts")
	})

	it("reports a weak new password", () => {
		expect(
			describeAuthError({ code: "PASSWORD_TOO_SHORT", status: 400 }).kind
		).toBe("weakPassword")
	})

	it("reports an expired session on a plain 401", () => {
		expect(describeAuthError({ status: 401 }).kind).toBe("sessionExpired")
	})

	it("falls back to the generic message", () => {
		expect(describeAuthError({ status: 500 }).kind).toBe("generic")
		expect(describeAuthError(null).kind).toBe("generic")
		expect(describeAuthError(undefined).kind).toBe("generic")
	})
})
