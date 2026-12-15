// @vitest-environment jsdom
import { renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { createQueryWrapper } from "@/test/query-wrapper"
import { useSignOut } from "./use-sign-out"

const { signOut, replace, refresh } = vi.hoisted(() => ({
	signOut: vi.fn(),
	replace: vi.fn(),
	refresh: vi.fn()
}))

vi.mock("@/lib/auth-client", () => ({ authClient: { signOut } }))
vi.mock("next/navigation", () => ({
	useRouter: () => ({ replace, refresh })
}))

beforeEach(() => {
	vi.clearAllMocks()
})

describe("useSignOut", () => {
	it("signs out, clears cached data and goes to login", async () => {
		signOut.mockResolvedValue({ data: { success: true }, error: null })
		const { wrapper, queryClient } = createQueryWrapper()
		queryClient.setQueryData(["expenses"], [1])
		const { result } = renderHook(() => useSignOut(), { wrapper })

		await result.current()

		expect(signOut).toHaveBeenCalledOnce()
		expect(queryClient.getQueryData(["expenses"])).toBeUndefined()
		expect(replace).toHaveBeenCalledWith("/login")
		expect(refresh).toHaveBeenCalledOnce()
	})

	it("stays put and keeps the data when the call throws", async () => {
		signOut.mockRejectedValue(new Error("network"))
		const { wrapper, queryClient } = createQueryWrapper()
		queryClient.setQueryData(["expenses"], [1])
		const { result } = renderHook(() => useSignOut(), { wrapper })

		await expect(result.current()).rejects.toThrow("network")

		expect(queryClient.getQueryData(["expenses"])).toEqual([1])
		expect(replace).not.toHaveBeenCalled()
		expect(refresh).not.toHaveBeenCalled()
	})

	it("throws the error when the API answers with one", async () => {
		const error = { status: 500, message: "boom" }
		signOut.mockResolvedValue({ data: null, error })
		const { wrapper, queryClient } = createQueryWrapper()
		queryClient.setQueryData(["expenses"], [1])
		const { result } = renderHook(() => useSignOut(), { wrapper })

		await expect(result.current()).rejects.toBe(error)

		expect(queryClient.getQueryData(["expenses"])).toEqual([1])
		expect(replace).not.toHaveBeenCalled()
	})
})
