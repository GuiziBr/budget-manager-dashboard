// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { ThemeProvider } from "@/providers/theme-provider"
import { LoginForm } from "./LoginForm"

const { signInEmail, replace, refresh, toastError } = vi.hoisted(() => ({
	toastError: vi.fn(),
	signInEmail: vi.fn(),
	replace: vi.fn(),
	refresh: vi.fn()
}))

vi.mock("@/lib/auth-client", () => ({
	authClient: { signIn: { email: signInEmail } }
}))
vi.mock("sonner", () => ({ toast: { error: toastError } }))
vi.mock("next/navigation", () => ({
	useRouter: () => ({ replace, refresh })
}))

beforeEach(() => {
	vi.clearAllMocks()
	window.localStorage.clear()
	document.documentElement.className = "dark"
})

const renderForm = (next?: string) =>
	render(<LoginForm next={next} />, { wrapper: ThemeProvider })

async function fill(email = "dev@example.com", password = "secret-password") {
	const user = userEvent.setup()
	await user.type(screen.getByLabelText("Email"), email)
	await user.type(screen.getByLabelText("Password"), password)
	await user.click(screen.getByRole("button", { name: "Sign in" }))
}

describe("LoginForm", () => {
	it("has no sign-up or password reset flow", () => {
		renderForm()

		expect(screen.queryByRole("link")).toBeNull()
		expect(screen.queryByText(/contact the administrator/i)).toBeNull()
	})

	it("signs in and goes to the requested page", async () => {
		signInEmail.mockResolvedValue({
			data: { token: "must-be-ignored", user: {} },
			error: null
		})
		renderForm("/month?period=2026-03")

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
		renderForm()

		await fill()

		await waitFor(() => expect(replace).toHaveBeenCalledWith("/month"))
	})

	it("never follows an unsafe next path", async () => {
		signInEmail.mockResolvedValue({ data: {}, error: null })
		renderForm("//evil.example")

		await fill()

		await waitFor(() => expect(replace).toHaveBeenCalledWith("/month"))
	})

	it("shows one generic toast for bad credentials", async () => {
		signInEmail.mockResolvedValue({
			data: null,
			error: { status: 401, code: "INVALID_EMAIL_OR_PASSWORD", message: "x" }
		})
		renderForm()

		await fill()

		await waitFor(() =>
			expect(toastError).toHaveBeenCalledWith("Invalid email or password.")
		)
		expect(replace).not.toHaveBeenCalled()
	})

	it("asks the user to wait when rate limited", async () => {
		signInEmail.mockResolvedValue({ data: null, error: { status: 429 } })
		renderForm()

		await fill()

		await waitFor(() =>
			expect(toastError).toHaveBeenCalledWith(
				"Too many attempts. Wait a minute and try again."
			)
		)
	})

	it("shows the generic message in a toast when the request fails", async () => {
		signInEmail.mockRejectedValue(new TypeError("network"))
		renderForm()

		await fill()

		await waitFor(() =>
			expect(toastError).toHaveBeenCalledWith(
				"Something went wrong. Try again."
			)
		)
	})

	it("validates the fields before calling the API", async () => {
		const user = userEvent.setup()
		renderForm()

		await user.click(screen.getByRole("button", { name: "Sign in" }))

		expect(await screen.findAllByRole("alert")).not.toHaveLength(0)
		expect(signInEmail).not.toHaveBeenCalled()
	})

	it("shows a visible message under each invalid field", async () => {
		const user = userEvent.setup()
		renderForm()

		await user.click(screen.getByRole("button", { name: "Sign in" }))

		expect(await screen.findByText("Enter your email.")).toBeVisible()
		expect(screen.getByText("Enter your password.")).toBeVisible()
		expect(screen.getByLabelText("Email")).toHaveAttribute(
			"aria-invalid",
			"true"
		)
	})

	it("shows and hides the password", async () => {
		const user = userEvent.setup()
		renderForm()
		const field = screen.getByLabelText("Password")
		expect(field).toHaveAttribute("type", "password")

		await user.click(screen.getByRole("button", { name: "Show password" }))
		expect(field).toHaveAttribute("type", "text")
		expect(
			screen.getByRole("button", { name: "Hide password" })
		).toHaveAttribute("aria-pressed", "true")

		await user.click(screen.getByRole("button", { name: "Hide password" }))
		expect(field).toHaveAttribute("type", "password")
	})

	it("has no forgot-password link", () => {
		renderForm()
		expect(screen.queryByText(/forgot password/i)).toBeNull()
	})

	it("switches the theme from the sign-in screen", async () => {
		const user = userEvent.setup()
		renderForm()

		await user.click(
			screen.getByRole("button", { name: "Switch to light theme" })
		)

		expect(
			screen.getByRole("button", { name: "Switch to dark theme" })
		).toBeVisible()
	})

	it("keeps a line for each field message so the form does not move", async () => {
		const user = userEvent.setup()
		renderForm()
		const before = document.querySelectorAll(".min-h-5").length

		await user.click(screen.getByRole("button", { name: "Sign in" }))
		await screen.findByText("Enter your email.")

		expect(before).toBe(2)
		expect(document.querySelectorAll(".min-h-5")).toHaveLength(2)
	})
})
