// @vitest-environment jsdom
import { renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { parseAddTarget, useMonthAddParam } from "./use-month-add-param"

const nav = vi.hoisted(() => ({ search: "", replace: vi.fn() }))
vi.mock("next/navigation", () => ({
	useSearchParams: () => new URLSearchParams(nav.search),
	useRouter: () => ({ replace: nav.replace })
}))

beforeEach(() => {
	nav.search = ""
	nav.replace.mockClear()
})

describe("parseAddTarget", () => {
	it("knows recurring and nothing else", () => {
		expect(parseAddTarget("recurring")).toBe("recurring")
		for (const value of [null, "", "income", "Recurring"]) {
			expect(parseAddTarget(value)).toBeNull()
		}
	})
})

describe("useMonthAddParam", () => {
	it("reads the target from the address", () => {
		nav.search = "add=recurring"
		expect(renderHook(() => useMonthAddParam()).result.current.target).toBe(
			"recurring"
		)
	})

	it("has no target without the parameter", () => {
		expect(
			renderHook(() => useMonthAddParam()).result.current.target
		).toBeNull()
	})

	it("clears only its own parameter, replacing the entry", () => {
		nav.search = "period=2026-11&add=recurring"
		renderHook(() => useMonthAddParam()).result.current.clear()
		expect(nav.replace).toHaveBeenCalledWith("/month?period=2026-11", {
			scroll: false
		})
	})

	it("leaves a clean address when it was the only parameter", () => {
		nav.search = "add=recurring"
		renderHook(() => useMonthAddParam()).result.current.clear()
		expect(nav.replace).toHaveBeenCalledWith("/month", { scroll: false })
	})
})
