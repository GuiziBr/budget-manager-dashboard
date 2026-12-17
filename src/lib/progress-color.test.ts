import { describe, expect, it } from "vitest"
import { dangerMix, dangerMixColor } from "./progress-color"

describe("dangerMix", () => {
	it("is 0 when there is no ratio", () => {
		expect(dangerMix(null)).toBe(0)
		expect(dangerMix(Number.NaN)).toBe(0)
	})

	it("is 0 up to half the budget", () => {
		expect(dangerMix(0)).toBe(0)
		expect(dangerMix(0.5)).toBe(0)
	})

	it("grows linearly between 50% and 100%", () => {
		expect(dangerMix(0.625)).toBe(25)
		expect(dangerMix(0.75)).toBe(50)
		expect(dangerMix(0.9)).toBe(80)
	})

	it("is fully danger at and above 100%", () => {
		expect(dangerMix(1)).toBe(100)
		expect(dangerMix(1.7)).toBe(100)
	})
})

describe("dangerMixColor", () => {
	it("blends the danger token into the accent token", () => {
		expect(dangerMixColor(40)).toBe(
			"color-mix(in srgb, var(--danger) 40%, var(--primary-text))"
		)
	})

	it("clamps the amount to 0-100", () => {
		expect(dangerMixColor(-10)).toContain("var(--danger) 0%")
		expect(dangerMixColor(250)).toContain("var(--danger) 100%")
	})
})
