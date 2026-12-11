import { NextRequest } from "next/server"
import { describe, expect, it } from "vitest"
import { PATHNAME_HEADER } from "@/lib/auth-redirect"
import { config, proxy } from "./proxy"

const request = (path: string, cookie?: string) =>
	new NextRequest(`http://localhost:3001${path}`, {
		headers: cookie ? { cookie } : {}
	})

describe("proxy", () => {
	it("sends a visitor without a session cookie to login, remembering the page", () => {
		const response = proxy(request("/month?period=2026-03"))

		expect(response.status).toBe(307)
		expect(response.headers.get("location")).toBe(
			"http://localhost:3001/login?next=%2Fmonth%3Fperiod%3D2026-03"
		)
	})

	it("lets a request with the session cookie through and names the page", () => {
		const response = proxy(
			request("/recurring?x=1", "better-auth.session_token=abc")
		)

		expect(response.headers.get("location")).toBeNull()
		expect(
			response.headers.get(`x-middleware-request-${PATHNAME_HEADER}`)
		).toBe("/recurring?x=1")
	})

	it("accepts the __Secure- cookie used over HTTPS", () => {
		const response = proxy(
			request("/month", "__Secure-better-auth.session_token=abc")
		)

		expect(response.headers.get("location")).toBeNull()
	})
})

describe("proxy matcher", () => {
	const matches = (path: string) =>
		new RegExp(`^${config.matcher[0]}$`).test(path)

	it.each(["/", "/month", "/management/banks", "/loginx"])(
		"runs on %s",
		(path) => {
			expect(matches(path)).toBe(true)
		}
	)

	it.each([
		"/login",
		"/login/x",
		"/api/auth/sign-in/email",
		"/api/backend/expenses",
		"/_next/static/chunk.js",
		"/favicon.ico"
	])("skips %s", (path) => {
		expect(matches(path)).toBe(false)
	})
})
