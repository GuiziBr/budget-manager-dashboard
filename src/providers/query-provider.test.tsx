// @vitest-environment jsdom
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api"
import { QueryProvider } from "./query-provider"

function Probe() {
	const client = useQueryClient()
	const defaults = client.getDefaultOptions().queries
	return (
		<p>
			{String(defaults?.staleTime)}|{String(defaults?.refetchOnWindowFocus)}
		</p>
	)
}

function Data() {
	const { data } = useQuery({ queryKey: ["k"], queryFn: async () => "loaded" })
	return <p>{data ?? "pending"}</p>
}

function Failing() {
	useQuery({
		queryKey: ["failing"],
		queryFn: async () => {
			throw new ApiError("Unauthorized", 401)
		},
		retry: false
	})
	return null
}

const clients: unknown[] = []

function Capture() {
	clients.push(useQueryClient())
	return null
}

describe("QueryProvider", () => {
	it("renders its children", () => {
		render(
			<QueryProvider>
				<span>child</span>
			</QueryProvider>
		)

		expect(screen.getByText("child")).toBeInTheDocument()
	})

	it("configures a 30s stale time and refetch on window focus", () => {
		render(
			<QueryProvider>
				<Probe />
			</QueryProvider>
		)

		expect(screen.getByText("30000|true")).toBeInTheDocument()
	})

	it("lets descendants run queries", async () => {
		render(
			<QueryProvider>
				<Data />
			</QueryProvider>
		)

		expect(await screen.findByText("loaded")).toBeInTheDocument()
	})

	it("keeps the same client across re-renders", () => {
		clients.length = 0
		const { rerender } = render(
			<QueryProvider>
				<Capture />
			</QueryProvider>
		)

		rerender(
			<QueryProvider>
				<Capture />
			</QueryProvider>
		)

		expect(new Set(clients).size).toBe(1)
	})

	describe("when the session expires", () => {
		const assign = vi.fn()

		afterEach(() => {
			vi.unstubAllGlobals()
			assign.mockReset()
		})

		function stubLocation(pathname: string) {
			vi.stubGlobal("location", { pathname, search: "?x=1", assign })
		}

		it("sends the user to login and back", async () => {
			stubLocation("/recurring")

			render(
				<QueryProvider>
					<Failing />
				</QueryProvider>
			)

			await waitFor(() =>
				expect(assign).toHaveBeenCalledWith("/login?next=%2Frecurring%3Fx%3D1")
			)
		})

		it("stays put on the login page", async () => {
			stubLocation("/login")

			render(
				<QueryProvider>
					<Failing />
				</QueryProvider>
			)

			await new Promise((resolve) => setTimeout(resolve, 20))
			expect(assign).not.toHaveBeenCalled()
		})
	})
})
