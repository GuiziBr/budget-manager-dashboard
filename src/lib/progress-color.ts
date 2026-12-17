// Spend ratio at which the envelope bar starts shifting from the default
// colour toward danger
export const DANGER_START_RATIO = 0.5

// How much danger colour (0-100) to blend into the bar for a spent/budget
// ratio: none up to DANGER_START_RATIO, then linear to fully danger at 100%
export function dangerMix(ratio: number | null): number {
	if (ratio === null || Number.isNaN(ratio) || ratio <= DANGER_START_RATIO)
		return 0
	if (ratio >= 1) return 100
	return Math.round(
		((ratio - DANGER_START_RATIO) / (1 - DANGER_START_RATIO)) * 100
	)
}

// CSS colour for the bar fill; theme-aware because it blends the semantic tokens
export function dangerMixColor(mix: number): string {
	const pct = Math.min(100, Math.max(0, mix))
	return `color-mix(in srgb, var(--danger) ${pct}%, var(--primary-text))`
}
