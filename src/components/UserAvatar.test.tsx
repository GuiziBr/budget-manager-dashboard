// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { UserAvatar } from "./UserAvatar"

const user = { name: "Ada", email: "ada@example.com", image: null }

describe("UserAvatar", () => {
	it("shows the initial of the name without a picture", () => {
		render(<UserAvatar user={user} />)
		expect(screen.getByText("A")).toBeInTheDocument()
	})

	it("falls back to the email initial without a name", () => {
		render(
			<UserAvatar user={{ ...user, name: "", email: "zed@example.com" }} />
		)
		expect(screen.getByText("Z")).toBeInTheDocument()
	})

	it("shows the picture without sending a referrer", () => {
		const { container } = render(
			<UserAvatar user={{ ...user, image: "https://github.com/guizibr.png" }} />
		)
		const img = container.querySelector("img")
		expect(img).toHaveAttribute("src", "https://github.com/guizibr.png")
		expect(img).toHaveAttribute("referrerpolicy", "no-referrer")
		expect(screen.queryByText("A")).toBeNull()
	})

	it("falls back to the initial when the picture fails to load", () => {
		const { container } = render(
			<UserAvatar user={{ ...user, image: "https://x.test/broken.png" }} />
		)
		const img = container.querySelector("img")
		if (!img) throw new Error("no img")

		fireEvent.error(img)

		expect(container.querySelector("img")).toBeNull()
		expect(screen.getByText("A")).toBeInTheDocument()
	})
})
