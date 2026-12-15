import { afterEach, describe, expect, it, vi } from "vitest"
import {
	fetchSessionUser,
	getServerSession,
	parseSessionUser
} from "./server-session"

vi.mock("next/headers", () => ({
	cookies: async () => ({ toString: () => "better-auth.session_token=abc" })
}))

const user = {
	id: "u1",
	name: "Dev",
	email: "dev@example.com",
	image: null,
	role: "admin",
	emailVerified: false
}

afterEach(() => {
	vi.restoreAllMocks()
	vi.unstubAllEnvs()
})

describe("parseSessionUser", () => {
	it("keeps only the user fields the UI needs", () => {
		const parsed = parseSessionUser({
			session: { token: "secret" },
			user
		})
		expect(parsed).toEqual({
			id: "u1",
			name: "Dev",
			email: "dev@example.com",
			image: null,
			role: "admin"
		})
		expect(JSON.stringify(parsed)).not.toContain("secret")
	})

	it("treats an unknown role as a regular user", () => {
		expect(parseSessionUser({ user: { ...user, role: "owner" } })?.role).toBe(
			"user"
		)
		expect(parseSessionUser({ user: { ...user, role: undefined } })?.role).toBe(
			"user"
		)
	})

	it("fills a missing name and keeps an image url", () => {
		const parsed = parseSessionUser({
			user: { ...user, name: undefined, image: "https://img/x.png" }
		})
		expect(parsed?.name).toBe("")
		expect(parsed?.image).toBe("https://img/x.png")
	})

	it.each([
		null,
		undefined,
		{},
		{ user: null },
		{ user: { id: 1 } },
		{ user: { id: "u" } }
	])("returns null for %j", (body) => {
		expect(parseSessionUser(body)).toBeNull()
	})
})

describe("fetchSessionUser", () => {
	it("forwards the cookie without caching and returns the user", async () => {
		vi.stubEnv("API_URL", "http://api.test")
		const fetchMock = vi
			.spyOn(globalThis, "fetch")
			.mockResolvedValue(Response.json({ session: {}, user }))

		await expect(fetchSessionUser("a=b")).resolves.toMatchObject({
			id: "u1",
			role: "admin"
		})

		const [url, init] = fetchMock.mock.calls[0]
		expect(url).toBe("http://api.test/api/auth/get-session")
		expect(init).toMatchObject({
			headers: { cookie: "a=b" },
			cache: "no-store"
		})
	})

	it("uses the local API when API_URL is not set", async () => {
		vi.stubEnv("API_URL", "")
		const fetchMock = vi
			.spyOn(globalThis, "fetch")
			.mockResolvedValue(Response.json(null))

		await fetchSessionUser("a=b")

		expect(fetchMock.mock.calls[0][0]).toBe(
			"http://localhost:3002/api/auth/get-session"
		)
	})

	it("skips the request when there is no cookie", async () => {
		const fetchMock = vi.spyOn(globalThis, "fetch")
		await expect(fetchSessionUser("")).resolves.toBeNull()
		expect(fetchMock).not.toHaveBeenCalled()
	})

	it("returns null for the null body of a missing session", async () => {
		vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json(null))
		await expect(fetchSessionUser("a=b")).resolves.toBeNull()
	})

	it("returns null on an error status", async () => {
		vi.spyOn(globalThis, "fetch").mockResolvedValue(
			new Response("nope", { status: 500 })
		)
		await expect(fetchSessionUser("a=b")).resolves.toBeNull()
	})

	it("returns null when the API is unreachable", async () => {
		vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("down"))
		await expect(fetchSessionUser("a=b")).resolves.toBeNull()
	})
})

describe("getServerSession", () => {
	it("looks the session up with the request cookies", async () => {
		const fetchMock = vi
			.spyOn(globalThis, "fetch")
			.mockResolvedValue(Response.json({ user }))

		await expect(getServerSession()).resolves.toMatchObject({ id: "u1" })

		expect(fetchMock.mock.calls[0][1]).toMatchObject({
			headers: { cookie: "better-auth.session_token=abc" }
		})
	})
})
