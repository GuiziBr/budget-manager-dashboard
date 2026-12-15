// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { createQueryWrapper } from "@/test/query-wrapper"
import { ChangePasswordDialog } from "./ChangePasswordDialog"

const { changePassword, toastSuccess, toastError } = vi.hoisted(() => ({
	toastError: vi.fn(),
	changePassword: vi.fn(),
	toastSuccess: vi.fn()
}))

vi.mock("@/lib/auth-client", () => ({ authClient: { changePassword } }))
vi.mock("sonner", () => ({
	toast: { success: toastSuccess, error: toastError }
}))

beforeEach(() => {
	vi.clearAllMocks()
})

function setup(open = true) {
	const onOpenChange = vi.fn()
	const { wrapper } = createQueryWrapper()
	const view = render(
		<ChangePasswordDialog open={open} onOpenChange={onOpenChange} />,
		{ wrapper }
	)
	return { onOpenChange, ...view }
}

async function fill(
	current = "old-password",
	next = "new-password-1",
	confirm = next
) {
	const user = userEvent.setup()
	await user.type(screen.getByLabelText("Current password"), current)
	await user.type(screen.getByLabelText("New password"), next)
	await user.type(screen.getByLabelText("Confirm new password"), confirm)
	await user.click(screen.getByRole("button", { name: "Change password" }))
	return user
}

describe("ChangePasswordDialog", () => {
	it("renders nothing while closed", () => {
		setup(false)
		expect(screen.queryByRole("dialog")).toBeNull()
	})

	it("changes the password and ends the other sessions", async () => {
		changePassword.mockResolvedValue({ data: { token: null }, error: null })
		const { onOpenChange } = setup()

		await fill()

		await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
		expect(changePassword).toHaveBeenCalledWith({
			currentPassword: "old-password",
			newPassword: "new-password-1",
			revokeOtherSessions: true
		})
		expect(toastSuccess).toHaveBeenCalledWith("Password changed.")
	})

	it("puts a wrong current password on its own field, not as an expired session", async () => {
		changePassword.mockResolvedValue({
			data: null,
			error: { status: 400, code: "INVALID_PASSWORD", message: "x" }
		})
		const { onOpenChange } = setup()

		await fill()

		await waitFor(() =>
			expect(toastError).toHaveBeenCalledWith(
				"Your current password is incorrect."
			)
		)
		expect(screen.getByLabelText("Current password")).toHaveAttribute(
			"aria-invalid",
			"true"
		)
		expect(onOpenChange).not.toHaveBeenCalledWith(false)
	})

	it("reports an expired session", async () => {
		changePassword.mockResolvedValue({ data: null, error: { status: 401 } })
		setup()

		await fill()

		await waitFor(() =>
			expect(toastError).toHaveBeenCalledWith(
				"Your session expired. Sign in again."
			)
		)
	})

	it("shows the generic message when the request throws", async () => {
		changePassword.mockRejectedValue(new TypeError("network"))
		setup()

		await fill()

		await waitFor(() =>
			expect(toastError).toHaveBeenCalledWith(
				"Something went wrong. Try again."
			)
		)
	})

	it("does not call the API when the confirmation differs", async () => {
		setup()

		await fill("old-password", "new-password-1", "other-password")

		expect(changePassword).not.toHaveBeenCalled()
	})

	it("closes on Cancel", async () => {
		const { onOpenChange } = setup()
		const user = userEvent.setup()

		await user.click(screen.getByRole("button", { name: "Cancel" }))

		expect(onOpenChange).toHaveBeenCalledWith(false)
	})

	it("clears the form when it opens again", async () => {
		changePassword.mockResolvedValue({
			data: null,
			error: { status: 400, code: "INVALID_PASSWORD" }
		})
		const onOpenChange = vi.fn()
		const { wrapper } = createQueryWrapper()
		const { rerender } = render(
			<ChangePasswordDialog open onOpenChange={onOpenChange} />,
			{ wrapper }
		)
		await fill()
		await waitFor(() => expect(toastError).toHaveBeenCalled())

		rerender(<ChangePasswordDialog open={false} onOpenChange={onOpenChange} />)
		rerender(<ChangePasswordDialog open onOpenChange={onOpenChange} />)

		expect(await screen.findByLabelText("Current password")).toHaveValue("")
		expect(screen.getByLabelText("Current password")).not.toHaveAttribute(
			"aria-invalid",
			"true"
		)
	})

	it("shows and hides each password field on its own", async () => {
		const user = userEvent.setup()
		setup()
		const current = screen.getByLabelText("Current password")
		const next = screen.getByLabelText("New password")
		const confirm = screen.getByLabelText("Confirm new password")
		const toggles = screen.getAllByRole("button", { name: "Show password" })
		expect(toggles).toHaveLength(3)

		await user.click(toggles[1])

		expect(current).toHaveAttribute("type", "password")
		expect(next).toHaveAttribute("type", "text")
		expect(confirm).toHaveAttribute("type", "password")

		await user.click(screen.getByRole("button", { name: "Hide password" }))
		expect(next).toHaveAttribute("type", "password")
	})

	it("shows a message under an invalid field without a layout shift", async () => {
		const user = userEvent.setup()
		setup()
		const slots = document.querySelectorAll(".min-h-5").length

		await user.click(screen.getByRole("button", { name: "Change password" }))

		expect(
			await screen.findByText("Enter your current password.")
		).toBeVisible()
		expect(slots).toBe(3)
		expect(document.querySelectorAll(".min-h-5")).toHaveLength(3)
	})
})
