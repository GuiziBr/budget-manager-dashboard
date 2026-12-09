// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { DollarSign } from "lucide-react"
import { createRef } from "react"
import { describe, expect, it } from "vitest"
import { Input } from "@/components/ui/input"

describe("Input", () => {
	it("focuses the input when the frame around it is clicked", async () => {
		const user = userEvent.setup()
		const { container } = render(<Input aria-label="Amount" icon={DollarSign} />)
		await user.click(container.firstElementChild as HTMLElement)
		expect(screen.getByLabelText("Amount")).toHaveFocus()
	})

	it("leaves a disabled input alone", async () => {
		const user = userEvent.setup()
		const { container } = render(<Input aria-label="Amount" disabled />)
		await user.click(container.firstElementChild as HTMLElement)
		expect(screen.getByLabelText("Amount")).not.toHaveFocus()
	})

	it("forwards a function ref and an object ref to the input", () => {
		const objectRef = createRef<HTMLInputElement>()
		let functionRef: HTMLInputElement | null = null
		render(
			<>
				<Input aria-label="One" ref={objectRef} />
				<Input
					aria-label="Two"
					ref={(node) => {
						functionRef = node
					}}
				/>
			</>
		)
		expect(objectRef.current).toBe(screen.getByLabelText("One"))
		expect(functionRef).toBe(screen.getByLabelText("Two"))
	})
})
