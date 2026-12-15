import { describe, expect, it } from "vitest"
import { hasSessionCookie, loginHref, safeNextPath } from "./auth-redirect"

describe("safeNextPath", () => {
	it("keeps an in-app path with its query", () => {
		expect(safeNextPath("/month?period=2026-03")).toBe("/month?period=2026-03")
	})

	it.each([
		["nothing", undefined],
		["empty", ""],
		["null", null],
		["a relative path", "month"],
		["an absolute URL", "https://evil.example/month"],
		["a protocol-relative URL", "//evil.example"],
		["a backslash host", "/\\evil.example"],
		["an embedded tab", "/\t/evil.example"],
		["the login page", "/login"],
		["the login page with a query", "/login?next=/month"],
		["a login subpath", "/login/x"]
	])("falls back to the default for %s", (_name, raw) => {
		expect(safeNextPath(raw)).toBe("/month")
	})

	it("uses the given fallback", () => {
		expect(safeNextPath("//x", "/other")).toBe("/other")
	})
})

describe("loginHref", () => {
	it("adds an encoded next path", () => {
		expect(loginHref("/month?period=2026-03")).toBe(
			"/login?next=%2Fmonth%3Fperiod%3D2026-03"
		)
	})

	it("omits an unsafe or missing next path", () => {
		expect(loginHref()).toBe("/login")
		expect(loginHref("//evil.example")).toBe("/login")
		expect(loginHref("/login")).toBe("/login")
	})
})

describe("hasSessionCookie", () => {
	it("accepts the plain and the __Secure- cookie", () => {
		expect(
			hasSessionCookie((name) => name === "better-auth.session_token")
		).toBe(true)
		expect(
			hasSessionCookie((name) => name === "__Secure-better-auth.session_token")
		).toBe(true)
	})

	it("rejects other cookies", () => {
		expect(hasSessionCookie((name) => name === "theme")).toBe(false)
	})
})
