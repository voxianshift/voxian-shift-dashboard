// Adoption evidence score for the Curve, from the sources a person has approved.
// Formula and thresholds follow Engine Spec v0.1 section 6 (prototype assumptions, not validated):
//   eff = trust weight x region factor (x recency, off by default; see adoptionAt),  W = sum(eff),  S = sum(eff x stage) / W,
//   S_adj = S x W / (W + k).
// It is a separate measure from the exposure on the Curve's axis: it is not the share of
// employers or tasks using AI. With no approved evidence nothing is drawn; with too little it is
// drawn as a provisional point, never as a band.

import {
  EVIDENCE,
  MIN_PUBLISHERS,
  MIN_WEIGHT,
  REGION_FACTOR,
  TRUST_TIERS,
  type AdoptionStage,
  type EvidenceItem,
  type ReviewStatus,
  type RoleId,
} from "./curve-evidence"

export const ADOPTION_PARAMS = {
  stage: { pilot: 0.25, partial_production: 0.6, full_production: 1 } satisfies Record<
    AdoptionStage,
    number
  >,
  shrinkage: 1, // k
  halfLifeDays: 180,
} as const

export type AdoptionState = "none" | "insufficient" | "counted"
export type AdoptionReading = {
  state: AdoptionState
  /** S_adj, 0 to 1. Provisional (no band) when the state is "insufficient"; null when "none". */
  signal: number | null
  weight: number
  publishers: number
}

// The three jobs the review screen covers, by the O*NET code the Curve page already has.
const ROLE_BY_CODE: Record<string, RoleId> = {
  "41-3091.00": "sales",
  "43-4051.00": "cs",
  "13-1199.06": "ecom",
}
export const roleKeyForCode = (code: string): RoleId | null => ROLE_BY_CODE[code] ?? null

// Engine Spec 6.2: below 0.35 Emerging, 0.35 to below 0.60 Visible, 0.60 or more Widespread.
export function adoptionBand(signal: number): "Emerging" | "Visible" | "Widespread" {
  if (signal < 0.35) return "Emerging"
  if (signal < 0.6) return "Visible"
  return "Widespread"
}

const DAY = 86_400_000
const round3 = (value: number) => Math.round(value * 1000) / 1000

function affects(item: EvidenceItem, role: RoleId | null): boolean {
  return item.affects === "all" || (role !== null && item.affects.includes(role))
}

/** The score as of a date, using only approved sources published on or before it. */
export function adoptionAt(
  role: RoleId | null,
  status: Readonly<Record<string, ReviewStatus>>,
  asOf: Date,
  items: readonly EvidenceItem[] = EVIDENCE,
  options: { recency?: boolean } = {},
): AdoptionReading {
  const used = items.filter(
    (item) =>
      status[item.id] === "approved" &&
      item.kind === "adoption" &&
      item.stage !== null &&
      item.published !== null &&
      new Date(item.published).getTime() <= asOf.getTime() &&
      affects(item, role),
  )
  if (used.length === 0) return { state: "none", signal: null, weight: 0, publishers: 0 }

  let weight = 0
  let staged = 0
  for (const item of used) {
    const ageDays = (asOf.getTime() - new Date(item.published!).getTime()) / DAY
    // The Engine Spec fades old evidence (half-life 180 days). That is off by default here: on a
    // trend line it makes adoption seem to fall just because no new article was published.
    const recency = options.recency ? 0.5 ** (ageDays / ADOPTION_PARAMS.halfLifeDays) : 1
    const eff = TRUST_TIERS[item.tier].weight * REGION_FACTOR[item.region] * recency
    weight += eff
    staged += eff * ADOPTION_PARAMS.stage[item.stage!]
  }
  const publishers = new Set(used.map((item) => item.publisher)).size
  const raw = staged / weight
  const signal = round3((raw * weight) / (weight + ADOPTION_PARAMS.shrinkage))
  // Engine Spec 6.2 step 7: with too little evidence the score is shown without a band.
  const enough = weight >= MIN_WEIGHT && publishers >= MIN_PUBLISHERS
  return { state: enough ? "counted" : "insufficient", signal, weight: round3(weight), publishers }
}

// The points on the Curve: end of 2024, end of 2025 and today (the page's NOW).
export const ADOPTION_DATES = [
  { label: "2024", at: new Date("2024-12-31") },
  { label: "2025", at: new Date("2025-12-31") },
  { label: "NOW", at: new Date("2026-12-02") },
] as const

export type AdoptionPoint = { label: string; reading: AdoptionReading }

export function adoptionSeries(
  role: RoleId | null,
  status: Readonly<Record<string, ReviewStatus>>,
  items: readonly EvidenceItem[] = EVIDENCE,
): AdoptionPoint[] {
  return ADOPTION_DATES.map(({ label, at }) => ({
    label,
    reading: adoptionAt(role, status, at, items),
  }))
}
