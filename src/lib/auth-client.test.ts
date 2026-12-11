import { describe, expect, it } from "vitest"
import { authClient } from "./auth-client"

describe("authClient", () => {
	it("exposes the calls the app uses", () => {
		expect(typeof authClient.signIn.email).toBe("function")
		expect(typeof authClient.signOut).toBe("function")
		expect(typeof authClient.changePassword).toBe("function")
		expect(typeof authClient.listSessions).toBe("function")
		expect(typeof authClient.revokeSession).toBe("function")
		expect(typeof authClient.revokeOtherSessions).toBe("function")
	})
})
