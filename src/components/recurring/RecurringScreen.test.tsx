// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError, api } from "@/lib/api"
import { createQueryWrapper } from "@/test/query-wrapper"
import { RecurringScreen } from "./RecurringScreen"

const phone = vi.hoisted(() => ({ value: false }))
vi.mock("@/hooks/use-media-query", () => ({
	PHONE_QUERY: "phone",
	useMediaQuery: () => phone.value
}))

const NOW = new Date("2026-11-15T12:00:00Z")

beforeEach(() => {
	window.localStorage.clear()
	phone.value = false
	vi.useFakeTimers({ toFake: ["Date"] })
	vi.setSystemTime(NOW)
})
afterEach(() => {
	vi.useRealTimers()
	vi.restoreAllMocks()
})

const lookup = (id: string, name: string) => ({ id, name })
const bill = (over: Record<string, unknown>) => ({
	id: "b",
	categoryId: "c1",
	paymentTypeId: "p1",
	bankId: null,
	storeId: null,
	description: "Bill",
	amount: 10,
	startedAt: "2026-01-01",
	cancelledAt: null,
	monthsAlreadyPaid: 0,
	...over
})

const lists: Record<string, unknown[]> = {
	categories: [lookup("c1", "Housing")],
	"payment-types": [lookup("p1", "Credit card")],
	banks: [lookup("k1", "Nubank")],
	stores: [lookup("s1", "Landlord")]
}

function mockApi(bills: unknown[] | Error) {
	vi.spyOn(api, "get").mockImplementation(((endpoint: string) => {
		if (endpoint === "recurring-expenses")
			return bills instanceof Error
				? Promise.reject(bills)
				: Promise.resolve(bills)
		return Promise.resolve(lists[endpoint] ?? [])
	}) as never)
}

const setup = () => {
	const { wrapper } = createQueryWrapper()
	render(<RecurringScreen />, { wrapper })
}

describe("RecurringScreen", () => {
	it("shows a loading status first", () => {
		mockApi([])
		setup()
		expect(screen.getByRole("status")).toBeInTheDocument()
	})

	it("shows the empty state", async () => {
		mockApi([])
		setup()
		expect(
			await screen.findByText(/No recurring bills yet/)
		).toBeInTheDocument()
		expect(
			screen.getAllByRole("button", { name: "Add recurring bill" })
		).toHaveLength(1)
	})

	it("shows an error with a retry", async () => {
		mockApi(new ApiError("boom", 500))
		setup()
		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Couldn't load the recurring bills"
		)
		expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument()
	})

	it("lists active bills with months running, names and the ending badge", async () => {
		mockApi([
			bill({
				id: "1",
				description: "Rent",
				bankId: "k1",
				storeId: "s1",
				amount: 1500
			}),
			bill({ id: "2", description: "Netflix", cancelledAt: "2026-12-01" })
		])
		setup()
		const table = await screen.findByRole("table", { name: "Active" })
		const rent = within(table).getByRole("row", { name: /Rent/ })
		expect(rent).toHaveTextContent("Month 11")
		expect(rent).toHaveTextContent("Credit card")
		expect(rent).toHaveTextContent("Nubank")
		expect(rent).toHaveTextContent("Landlord")
		expect(rent).toHaveTextContent("Jan 2026")
		expect(
			within(table).getByRole("row", { name: /Netflix/ })
		).toHaveTextContent("Ends December")
		expect(screen.getByText("2 active", { exact: false })).toBeInTheDocument()
	})

	it("shows (deleted) for a lookup that is gone and a dash for none", async () => {
		mockApi([bill({ description: "Gym", categoryId: "gone" })])
		setup()
		const row = await screen.findByRole("row", { name: /Gym/ })
		expect(row).toHaveTextContent("(deleted)")
		expect(row).toHaveTextContent("—")
	})

	it("keeps cancelled bills in a collapsed section with the count stopped", async () => {
		mockApi([
			bill({ id: "1", description: "Rent" }),
			bill({ id: "2", description: "Old gym", cancelledAt: "2026-09-01" })
		])
		setup()
		await screen.findByRole("table", { name: "Active" })
		const toggle = screen.getByRole("button", { name: /Cancelled/ })
		expect(toggle).toHaveAttribute("aria-expanded", "false")
		await userEvent.click(toggle)
		expect(toggle).toHaveAttribute("aria-expanded", "true")
		const table = await screen.findByRole("table", { name: "Cancelled" })
		expect(
			within(table).getByRole("row", { name: /Old gym/ })
		).toHaveTextContent("Month 9")
	})

	it("hides the cancelled section when there are none", async () => {
		mockApi([bill({ description: "Rent" })])
		setup()
		await screen.findByRole("table", { name: "Active" })
		expect(screen.queryByRole("button", { name: /Cancelled/ })).toBeNull()
	})

	it("offers the row menu entries per status", async () => {
		mockApi([
			bill({ id: "1", description: "Rent" }),
			bill({ id: "2", description: "Netflix", cancelledAt: "2026-12-01" })
		])
		setup()
		await userEvent.click(
			await screen.findByRole("button", { name: "Actions for Rent" })
		)
		expect(
			screen.getByRole("menuitem", { name: "Cancel bill" })
		).toBeInTheDocument()
		await userEvent.keyboard("{Escape}")
		await userEvent.click(
			screen.getByRole("button", { name: "Actions for Netflix" })
		)
		expect(
			screen.getByRole("menuitem", { name: "Change end month" })
		).toBeInTheDocument()
	})

	it("omits Cancel for a cancelled bill", async () => {
		window.localStorage.setItem("recurring.cancelled.collapsed", "false")
		mockApi([bill({ description: "Old", cancelledAt: "2026-09-01" })])
		setup()
		// With no active bills the cancelled section is the only one
		await userEvent.click(
			await screen.findByRole("button", { name: "Actions for Old" })
		)
		expect(
			screen.queryByRole("menuitem", { name: /Cancel bill|Change end/ })
		).toBeNull()
		expect(screen.getByRole("menuitem", { name: "Delete" })).toBeInTheDocument()
	})

	it("renders cards on the phone", async () => {
		phone.value = true
		mockApi([bill({ description: "Rent", bankId: "k1" })])
		setup()
		const list = await screen.findByRole("list", { name: "Active" })
		expect(list).toHaveTextContent("Housing · Credit card · Nubank")
		expect(list).toHaveTextContent("Month 11 · Jan 2026")
	})

	it("shows an upcoming bill's start month", async () => {
		mockApi([bill({ description: "Future", startedAt: "2027-02-01" })])
		setup()
		expect(
			await screen.findByRole("row", { name: /Future/ })
		).toHaveTextContent("Starts Feb 2027")
	})
})
