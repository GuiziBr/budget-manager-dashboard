import { describe, expect, it } from "vitest"
import { ApiError } from "./api"
import {
	describeDevice,
	requireRevoked,
	sortSessions,
	toApiError,
	unwrapAuth
} from "./auth-session"

describe("unwrapAuth", () => {
	it("returns the data", () => {
		expect(unwrapAuth({ data: [1], error: null })).toEqual([1])
	})

	it("throws an ApiError with the status so a 401 can be handled globally", () => {
		expect(() =>
			unwrapAuth({ data: null, error: { status: 401, message: "no" } })
		).toThrow(ApiError)
		try {
			unwrapAuth({
				data: null,
				error: { status: 400, code: "INVALID_PASSWORD" }
			})
		} catch (error) {
			expect((error as ApiError).status).toBe(400)
			expect((error as ApiError).code).toBe("INVALID_PASSWORD")
		}
	})

	it("treats a missing body as a server error", () => {
		try {
			unwrapAuth({ data: null, error: null })
		} catch (error) {
			expect((error as ApiError).status).toBe(500)
		}
	})
})

describe("describeDevice", () => {
	it.each([
		[
			"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36",
			"Chrome on macOS"
		],
		[
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36 Edg/130.0",
			"Edge on Windows"
		],
		[
			"Mozilla/5.0 (Windows NT 10.0; rv:130.0) Gecko/20100101 Firefox/130.0",
			"Firefox on Windows"
		],
		[
			"Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile Safari/604.1",
			"Safari on iOS"
		],
		[
			"Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36",
			"Chrome on Android"
		],
		["Mozilla/5.0 (X11; Linux x86_64) Chrome/130.0 OPR/110", "Opera on Linux"],
		["curl/8.0", ""],
		["Safari/600", "Safari"],
		["Linux", "Linux"],
		[null, ""],
		[undefined, ""]
	])("labels %s", (userAgent, label) => {
		expect(describeDevice(userAgent)).toBe(label)
	})
})

describe("sortSessions", () => {
	const make = (id: string, createdAt: string) => ({
		id,
		token: `t-${id}`,
		createdAt
	})

	it("puts the current session first, then newest first", () => {
		const sorted = sortSessions(
			[
				make("old", "2026-01-01T00:00:00Z"),
				make("current", "2025-12-01T00:00:00Z"),
				make("new", "2026-02-01T00:00:00Z")
			],
			"current"
		)
		expect(sorted.map((s) => s.id)).toEqual(["current", "new", "old"])
	})

	it("does not change the input and copes with no current session", () => {
		const input = [
			make("a", "2026-01-01T00:00:00Z"),
			make("b", "2026-02-01T00:00:00Z")
		]
		expect(sortSessions(input, undefined).map((s) => s.id)).toEqual(["b", "a"])
		expect(input.map((s) => s.id)).toEqual(["a", "b"])
	})

	it("keeps the current session first when it is listed last", () => {
		const sorted = sortSessions(
			[
				make("a", "2026-03-01T00:00:00Z"),
				make("current", "2025-01-01T00:00:00Z")
			],
			"current"
		)
		expect(sorted[0].id).toBe("current")
	})
})

describe("toApiError", () => {
	it("keeps the status and code, defaulting to a server error", () => {
		const error = toApiError({ status: 403, code: "X", message: "no" })
		expect(error).toBeInstanceOf(ApiError)
		expect([error.status, error.code, error.message]).toEqual([403, "X", "no"])
		expect(toApiError(null).status).toBe(500)
	})
})

describe("requireRevoked", () => {
	it("passes a true or missing status through", () => {
		expect(requireRevoked({ status: true })).toEqual({ status: true })
		expect(requireRevoked({})).toEqual({})
	})

	it("rejects status false, which Better Auth answers with HTTP 200", () => {
		expect(() => requireRevoked({ status: false })).toThrow(ApiError)
	})
})
