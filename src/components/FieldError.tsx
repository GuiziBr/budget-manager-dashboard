/** The line is always there, so showing or clearing a message never moves the fields below. */
export function FieldError({ id, message }: { id: string; message?: string }) {
	return (
		<div className="min-h-5">
			{message && (
				<p id={id} role="alert" className="text-sm leading-5 text-danger">
					{message}
				</p>
			)}
		</div>
	)
}
