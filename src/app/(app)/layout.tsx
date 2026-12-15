import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { AppSidebar } from "@/components/AppSidebar"
import { BottomTabBar } from "@/components/BottomTabBar"
import { TopBar } from "@/components/TopBar"
import { loginHref, PATHNAME_HEADER } from "@/lib/auth-redirect"
import { getServerSession } from "@/lib/server-session"
import { SessionProvider } from "@/providers/session-provider"

export default async function AppLayout({
	children
}: Readonly<{
	children: React.ReactNode
}>) {
	// The proxy only saw a cookie; here the API confirms it is still a live session
	const user = await getServerSession()
	if (!user) redirect(loginHref((await headers()).get(PATHNAME_HEADER)))

	return (
		<SessionProvider user={user}>
			<div className="min-h-screen bg-background lg:flex">
				<AppSidebar className="sticky top-0 hidden h-screen lg:flex" />
				<main className="min-w-0 flex-1 py-8 pb-28 lg:flex lg:h-screen lg:flex-col lg:pb-0">
					<TopBar />
					{/* From lg the page scrolls inside this region, so a table can scroll on its own */}
					<div className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pb-6">
						{children}
					</div>
				</main>
				<BottomTabBar className="lg:hidden" />
			</div>
		</SessionProvider>
	)
}
