"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import type { SessionUser } from "@/types"

/** The user's picture, or their initial when there is none or it fails to load. */
export function UserAvatar({
	user,
	className
}: {
	user: Pick<SessionUser, "name" | "email" | "image">
	className?: string
}) {
	const [failedSrc, setFailedSrc] = useState<string | null>(null)
	const showImage = !!user.image && failedSrc !== user.image

	return (
		<span
			aria-hidden="true"
			className={cn(
				"flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-soft text-sm font-semibold text-primary-text",
				className
			)}
		>
			{showImage ? (
				// biome-ignore lint/performance/noImgElement: any host may serve the picture, so next/image's allow-list does not fit
				<img
					src={user.image ?? undefined}
					alt=""
					referrerPolicy="no-referrer"
					className="size-full object-cover"
					onError={() => setFailedSrc(user.image)}
				/>
			) : (
				(user.name || user.email).charAt(0).toUpperCase()
			)}
		</span>
	)
}
