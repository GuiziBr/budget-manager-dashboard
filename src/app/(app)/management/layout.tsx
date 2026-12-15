import { redirect } from "next/navigation"
import { DEFAULT_PATH } from "@/lib/navigation"
import { getServerSession } from "@/lib/server-session"

/** The shared lookups are edited by admins only; everyone else is sent to the Month screen. */
export default async function ManagementLayout({
	children
}: Readonly<{
	children: React.ReactNode
}>) {
	const session = await getServerSession()
	if (session?.role !== "admin") redirect(DEFAULT_PATH)

	return children
}
