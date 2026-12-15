"use client"

import { Eye, EyeOff } from "lucide-react"
import { forwardRef, useState } from "react"
import { Input, type InputProps } from "@/components/ui/input"
import { translations } from "@/constants/translations"
import { cn } from "@/lib/utils"

const t = translations.auth.password

interface PasswordInputProps
	extends Omit<InputProps, "type" | "icon" | "error" | "isCurrency"> {
	/** Red border and `aria-invalid`; the message itself is shown by the caller. */
	invalid?: boolean
}

/** A password field with an eye button that shows or hides what was typed. */
export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
	({ className, invalid, id, ...props }, ref) => {
		const [shown, setShown] = useState(false)

		return (
			<div className="relative">
				<Input
					{...props}
					id={id}
					ref={ref}
					type={shown ? "text" : "password"}
					aria-invalid={invalid}
					className={cn("h-11 pr-11", invalid && "border-danger", className)}
				/>
				<button
					type="button"
					onClick={() => setShown((value) => !value)}
					aria-label={shown ? t.hide : t.show}
					aria-pressed={shown}
					aria-controls={id}
					className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-r-lg text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
				>
					{shown ? (
						<EyeOff className="size-[18px]" aria-hidden="true" />
					) : (
						<Eye className="size-[18px]" aria-hidden="true" />
					)}
				</button>
			</div>
		)
	}
)
PasswordInput.displayName = "PasswordInput"
