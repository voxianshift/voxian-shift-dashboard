// The Curve: a per-role picture built from the role's ILO task exposure (mean μ, spread σ).
// Everything here is SIMULATED for the demo. It is not a measured trend or a forecast.
// Design values below were read off the approved mockup (voxian-shift v2.4.1, customer service,
// μ 0.58); they are marked "design value" and stay fixed until they are reviewed.

export type CurveStats = { mean: number; sd: number }
export type ScenarioId = "augmentation" | "autonomy" | "japac"
export type Point = { x: number; y: number }

// Mockup role used when a role's own task scores are not available yet (design value).
export const DEFAULT_CURVE_STATS: CurveStats = { mean: 0.58, sd: 0.12 }

// Canvas (design value): 800 x 240, axis 25% at y 185 and 100% at y 20, so y = 240 - 2.2 * percent.
export const CURVE_X = { y2024: 80, now: 420, control: 600, end: 760 } as const
export const percentToY = (percent: number) => 240 - 2.2 * percent
const PERCENT_TO_Y = percentToY

// Design values: where each point sits compared with NOW, read off the mockup.
const PAST_RATIO = { y2024: 0.44, y2025: 0.68 } as const
const SCENARIO_RATIO: Record<ScenarioId, number> = {
  augmentation: 1.24, // People + AI
  autonomy: 1.64, // More automation
  japac: 0.76, // Regional JAPAC dampening
}
const MIN_PERCENT = 5
const MAX_PERCENT = 98
// Fraction of the way from NOW to the end point where the curve bends (design value).
const BEND = 2 / 3
// Where the 2025 marker sits along the past line (design value, from the mockup).
const T_2025 = 0.54

const clampPercent = (value: number) => Math.min(MAX_PERCENT, Math.max(MIN_PERCENT, value))
const round = (value: number) => Math.round(value * 10) / 10

export type ScenarioGeometry = {
  path: string
  band: string
  end: Point
  percent: number
}

export type CurveGeometry = {
  stats: CurveStats
  now: Point & { percent: number }
  past: {
    path: string
    band: string
    start: Point & { percent: number }
    y2025: Point & { percent: number }
  }
  scenarios: Record<ScenarioId, ScenarioGeometry>
  /** Half height of the band in canvas units: the role's own σ, constant along the line. */
  bandHalf: number
}

export function curveGeometry(input: CurveStats = DEFAULT_CURVE_STATS): CurveGeometry {
  const stats = {
    mean: Math.min(1, Math.max(0, input.mean)),
    sd: Math.min(0.5, Math.max(0, input.sd)),
  }
  const nowPercent = clampPercent(stats.mean * 100)
  const now = { x: CURVE_X.now, y: round(PERCENT_TO_Y(nowPercent)), percent: nowPercent }
  const startPercent = clampPercent(nowPercent * PAST_RATIO.y2024)
  const start = { x: CURVE_X.y2024, y: round(PERCENT_TO_Y(startPercent)), percent: startPercent }
  // Same bend as the mockup: control point 40% of the way between the two x positions.
  const control: Point = { x: 240, y: round(start.y - (start.y - now.y) * 0.286) }
  const at = (t: number): Point => ({
    x: (1 - t) ** 2 * start.x + 2 * t * (1 - t) * control.x + t ** 2 * now.x,
    y: (1 - t) ** 2 * start.y + 2 * t * (1 - t) * control.y + t ** 2 * now.y,
  })
  const p2025 = at(T_2025)
  const y2025Percent = clampPercent(nowPercent * PAST_RATIO.y2025)
  const bandHalf = round(stats.sd * 100 * 2.2)

  const build = (id: ScenarioId): ScenarioGeometry => {
    const percent = clampPercent(nowPercent * SCENARIO_RATIO[id])
    const endY = round(PERCENT_TO_Y(percent))
    const controlY = round(now.y + (endY - now.y) * BEND)
    const h = bandHalf
    return {
      percent,
      end: { x: CURVE_X.end, y: endY },
      path: `M ${now.x} ${now.y} Q ${CURVE_X.control} ${controlY} ${CURVE_X.end} ${endY}`,
      band:
        `M ${now.x} ${round(now.y - h)} Q ${CURVE_X.control} ${round(controlY - h)} ${CURVE_X.end} ${round(endY - h)}` +
        ` L ${CURVE_X.end} ${round(endY + h)} Q ${CURVE_X.control} ${round(controlY + h)} ${now.x} ${round(now.y + h)} Z`,
    }
  }

  return {
    stats,
    now,
    past: {
      path: `M ${start.x} ${start.y} Q ${control.x} ${control.y} ${now.x} ${now.y}`,
      // Same constant ±σ band as the future lines, so the past and future widths match.
      band:
        `M ${start.x} ${round(start.y - bandHalf)} Q ${control.x} ${round(control.y - bandHalf)} ${now.x} ${round(now.y - bandHalf)}` +
        ` L ${now.x} ${round(now.y + bandHalf)} Q ${control.x} ${round(control.y + bandHalf)} ${start.x} ${round(start.y + bandHalf)} Z`,
      start,
      y2025: { x: round(p2025.x), y: round(p2025.y), percent: y2025Percent },
    },
    scenarios: {
      augmentation: build("augmentation"),
      autonomy: build("autonomy"),
      japac: build("japac"),
    },
    bandHalf,
  }
}

/** Outline of the normal curve for the role's task scores (0 to 1), scaled to a width x height box. */
export function bellPath(stats: CurveStats, width = 240, height = 80): string {
  const sd = Math.max(stats.sd, 0.02)
  const steps = 48
  const points: string[] = []
  for (let i = 0; i <= steps; i++) {
    const score = i / steps
    const density = Math.exp(-0.5 * ((score - stats.mean) / sd) ** 2)
    const x = round(score * width)
    const y = round(height - density * (height - 6))
    points.push(`${i === 0 ? "M" : "L"} ${x} ${y}`)
  }
  return points.join(" ")
}
