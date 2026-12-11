// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { LoginForm } from "./LoginForm"

const { signInEmail, replace, refresh } = vi.hoisted(() => ({
	signInEmail: vi.fn(),
	replace: vi.fn(),
	refresh: vi.fn()
}))

vi.mock("@/lib/auth-client", () => ({
	authClient: { signIn: { email: signInEmail } }
}))
vi.mock("next/navigation", () => ({
	useRouter: () => ({ replace, refresh })
}))

beforeEach(() => {
	vi.clearAllMocks()
})

async function fill(email = "dev@example.com", password = "secret-password") {
	const user = userEvent.setup()
	await user.type(screen.getByLabelText("Email"), email)
	await user.type(screen.getByLabelText("Password"), password)
	await user.click(screen.getByRole("button", { name: "Sign in" }))
}

describe("LoginForm", () => {
	it("has no sign-up or reset flow, only a hint to contact the administrator", () => {
		render(<LoginForm />)

		expect(
			screen.getByText("Contact the administrator to reset your password.")
		).toBeVisible()
		expect(screen.queryByRole("link")).toBeNull()
	})

	it("signs in and goes to the requested page", async () => {
		signInEmail.mockResolvedValue({
			data: { token: "must-be-ignored", user: {} },
			error: null
		})
		render(<LoginForm next="/month?period=2026-03" />)

		await fill()

		await waitFor(() =>
			expect(replace).toHaveBeenCalledWith("/month?period=2026-03")
		)
		expect(signInEmail).toHaveBeenCalledWith({
			email: "dev@example.com",
			password: "secret-password"
		})
		expect(refresh).toHaveBeenCalledOnce()
		expect(document.body.textContent).not.toContain("must-be-ignored")
	})

	it("goes to the default page without a next path", async () => {
		signInEmail.mockResolvedValue({ data: {}, error: null })
		render(<LoginForm />)

		await fill()

		await waitFor(() => expect(replace).toHaveBeenCalledWith("/month"))
	})

	it("never follows an unsafe next path", async () => {
		signInEmail.mockResolvedValue({ data: {}, error: null })
		render(<LoginForm next="//evil.example" />)

		await fill()

		await waitFor(() => expect(replace).toHaveBeenCalledWith("/month"))
	})

	it("shows one generic message for bad credentials", async () => {
		signInEmail.mockResolvedValue({
			data: null,
			error: { status: 401, code: "INVALID_EMAIL_OR_PASSWORD", message: "x" }
		})
		render(<LoginForm />)

		await fill()

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Invalid email or password."
		)
		expect(replace).not.toHaveBeenCalled()
	})

	it("asks the user to wait when rate limited", async () => {
		signInEmail.mockResolvedValue({ data: null, error: { status: 429 } })
		render(<LoginForm />)

		await fill()

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Too many attempts. Wait a minute and try again."
		)
	})

	it("shows the generic message when the request fails", async () => {
		signInEmail.mockRejectedValue(new TypeError("network"))
		render(<LoginForm />)

		await fill()

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Something went wrong. Try again."
		)
	})

	it("validates the fields before calling the API", async () => {
		const user = userEvent.setup()
		render(<LoginForm />)

		await user.click(screen.getByRole("button", { name: "Sign in" }))

		expect(await screen.findAllByRole("alert")).not.toHaveLength(0)
		expect(signInEmail).not.toHaveBeenCalled()
	})
})
