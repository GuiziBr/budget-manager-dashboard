import type { NextConfig } from "next"

/** Server-side only: the browser never sees the API host. */
const API_URL = process.env.API_URL || "http://localhost:3002"

const nextConfig: NextConfig = {
	async rewrites() {
		return [
			{ source: "/api/auth/:path*", destination: `${API_URL}/api/auth/:path*` },
			{ source: "/api/backend/:path*", destination: `${API_URL}/:path*` }
		]
	}
}

export default nextConfig
