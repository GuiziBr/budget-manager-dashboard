import { redirect } from "next/navigation"
import { LoginForm } from "@/components/LoginForm"
import { safeNextPath } from "@/lib/auth-redirect"
import { getServerSession } from "@/lib/server-session"

export default async function LoginPage({
	searchParams
}: {
	searchParams: Promise<{ next?: string | string[] }>
}) {
	const { next } = await searchParams
	const nextPath = typeof next === "string" ? next : undefined

	// Already signed in: skip the form
	if (await getServerSession()) redirect(safeNextPath(nextPath))

	return (
		<main className="flex min-h-screen items-center justify-center bg-background p-4">
			<LoginForm next={nextPath} />
		</main>
	)
}
