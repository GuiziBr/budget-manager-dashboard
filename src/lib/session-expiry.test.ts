import { describe, expect, it, vi } from "vitest"
import { ApiError } from "./api"
import { createSessionExpiryHandler, isUnauthorized } from "./session-expiry"

function setup(location = { pathname: "/month", search: "?period=2026-03" }) {
	const clearCache = vi.fn()
	const navigate = vi.fn()
	const handle = createSessionExpiryHandler({
		clearCache,
		getLocation: () => location,
		navigate
	})
	return { handle, clearCache, navigate }
}

describe("isUnauthorized", () => {
	it("is true only for a 401 ApiError", () => {
		expect(isUnauthorized(new ApiError("x", 401))).toBe(true)
		expect(isUnauthorized(new ApiError("x", 403))).toBe(false)
		expect(isUnauthorized(new Error("401"))).toBe(false)
		expect(isUnauthorized(null)).toBe(false)
	})
})

describe("createSessionExpiryHandler", () => {
	it("clears the cache and goes to login with the current page", () => {
		const { handle, clearCache, navigate } = setup()

		handle(new ApiError("Unauthorized", 401))

		expect(clearCache).toHaveBeenCalledOnce()
		expect(navigate).toHaveBeenCalledWith(
			"/login?next=%2Fmonth%3Fperiod%3D2026-03"
		)
	})

	it("redirects once when several requests fail together", () => {
		const { handle, navigate } = setup()

		handle(new ApiError("Unauthorized", 401))
		handle(new ApiError("Unauthorized", 401))

		expect(navigate).toHaveBeenCalledOnce()
	})

	it("ignores other errors", () => {
		const { handle, clearCache, navigate } = setup()

		handle(new ApiError("Forbidden", 403))
		handle(new TypeError("fetch failed"))

		expect(clearCache).not.toHaveBeenCalled()
		expect(navigate).not.toHaveBeenCalled()
	})

	it("does nothing on the login page", () => {
		const { handle, navigate } = setup({ pathname: "/login", search: "" })

		handle(new ApiError("Unauthorized", 401))

		expect(navigate).not.toHaveBeenCalled()
	})
})
