// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { TopBar } from "./TopBar"

const pathname = vi.hoisted(() => ({ current: "/recurring" }))
vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }))

beforeEach(() => {
	pathname.current = "/management"
})

describe("TopBar", () => {
	it("shows the page title as the main heading", () => {
		render(<TopBar />)

		expect(
			screen.getByRole("heading", { level: 1, name: "Management" })
		).toBeVisible()
	})

	it("shows no title on the Recurring screen, which has its own heading", () => {
		pathname.current = "/recurring"
		render(<TopBar />)

		expect(screen.queryByRole("heading")).not.toBeInTheDocument()
	})

	it("shows no title on the Month screen", () => {
		pathname.current = "/month"
		render(<TopBar />)

		expect(screen.queryByRole("heading")).not.toBeInTheDocument()
	})
})
