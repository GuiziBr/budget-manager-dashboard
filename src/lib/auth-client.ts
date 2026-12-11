import { createAuthClient } from "better-auth/react"

// No baseURL: it defaults to the current origin, which is correct behind the rewrites.
export const authClient = createAuthClient()
