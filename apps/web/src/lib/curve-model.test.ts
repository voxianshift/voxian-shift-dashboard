import { expect, test } from "vite-plus/test"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import {
  ADOPTION_PARAMS,
  adoptionAt,
  adoptionBand,
  adoptionSeries,
  roleKeyForCode,
} from "./curve-adoption"
import { bellPath, curveGeometry, DEFAULT_CURVE_STATS } from "./curve-model"
import { EVIDENCE, TRUST_TIERS, effectiveWeight, type ReviewStatus } from "./curve-evidence"
import DeveloperDashboardPage from "../app/(dashboard)/developer/page"
import { TooltipProvider } from "../components/ui/tooltip"

test("each role gets its own curve from its μ and σ", () => {
  const customerService = curveGeometry({ mean: 0.58, sd: 0.12 })
  const dataEntry = curveGeometry({ mean: 0.74, sd: 0.09 })
  const architect = curveGeometry({ mean: 0.35, sd: 0.15 })
  // A more exposed role starts higher on the page (smaller y) than a less exposed one.
  expect(dataEntry.now.y).toBeLessThan(customerService.now.y)
  expect(customerService.now.y).toBeLessThan(architect.now.y)
  expect(dataEntry.scenarios.augmentation.path).not.toBe(
    customerService.scenarios.augmentation.path,
  )
})

test("the default role sits where the approved mockup puts NOW, within a few pixels", () => {
  const geometry = curveGeometry(DEFAULT_CURVE_STATS)
  expect(Math.abs(geometry.now.y - 115)).toBeLessThan(4)
  // Same ordering as the mockup: Autonomous highest, Augmentation next, Regional JAPAC lowest.
  const { augmentation, autonomy, japac } = geometry.scenarios
  expect(autonomy.end.y).toBeLessThan(augmentation.end.y)
  expect(augmentation.end.y).toBeLessThan(geometry.now.y)
  expect(japac.end.y).toBeGreaterThan(geometry.now.y)
})

test("the band is the role's own σ and stays the same width along the line", () => {
  const narrow = curveGeometry({ mean: 0.5, sd: 0.04 })
  const wide = curveGeometry({ mean: 0.5, sd: 0.2 })
  expect(narrow.bandHalf).toBeLessThan(wide.bandHalf)
  expect(curveGeometry({ mean: 0.5, sd: 0 }).bandHalf).toBe(0)
  // The past line carries the same band as the future lines.
  expect(curveGeometry({ mean: 0.5, sd: 0.1 }).past.band).toMatch(/^M 80 /)
  expect(curveGeometry({ mean: 0.5, sd: 0 }).past.band).not.toBe(
    curveGeometry({ mean: 0.5, sd: 0.2 }).past.band,
  )
})

test("extreme values stay inside the chart", () => {
  for (const mean of [0, 1]) {
    const geometry = curveGeometry({ mean, sd: 0.5 })
    for (const scenario of Object.values(geometry.scenarios)) {
      expect(scenario.end.y).toBeGreaterThanOrEqual(20)
      expect(scenario.end.y).toBeLessThanOrEqual(240)
    }
  }
  expect(bellPath({ mean: 0.5, sd: 0 })).toMatch(/^M 0 /)
})

test("a more trusted source weighs more than an unknown article", () => {
  expect(TRUST_TIERS.peer_reviewed.weight).toBeGreaterThan(TRUST_TIERS.intl_org.weight)
  expect(TRUST_TIERS.intl_org.weight).toBeGreaterThan(TRUST_TIERS.consultancy.weight)
  expect(TRUST_TIERS.consultancy.weight).toBeGreaterThan(TRUST_TIERS.vendor.weight)
  expect(TRUST_TIERS.vendor.weight).toBeGreaterThan(TRUST_TIERS.media.weight)
  const journal = EVIDENCE.find((item) => item.id === "fang-2026")!
  const news = EVIDENCE.find((item) => item.id === "jakarta-post-2025-04-16")!
  expect(effectiveWeight(journal)).toBeGreaterThan(effectiveWeight(news))
})

const NOW = new Date("2026-12-02")
const approve = (...ids: string[]): Record<string, ReviewStatus> =>
  Object.fromEntries(ids.map((id) => [id, "approved" as const]))

test("only approved adoption evidence counts, and commentary or exposure studies never do", () => {
  expect(adoptionAt("sales", {}, NOW).state).toBe("none")
  expect(adoptionAt("sales", approve("jakarta-post-2025-04-16", "ilo-wp140"), NOW).state).toBe(
    "none",
  )
  expect(adoptionAt("sales", { "fang-2026": "rejected" }, NOW).state).toBe("none")
  expect(adoptionAt("sales", approve("fang-2026"), NOW).state).toBe("insufficient")
})

test("with too little evidence the score is provisional, never a band", () => {
  const reading = adoptionAt("sales", approve("salesforce-state-of-sales-2026"), NOW)
  // One vendor source: below both the publisher minimum and the weight minimum.
  expect(reading.state).toBe("insufficient")
  expect(reading.signal).not.toBeNull()
  expect(reading.signal!).toBeGreaterThan(0)
  expect(reading.signal!).toBeLessThan(0.35)
})

test("evidence does not fade just because time passes, unless recency is switched on", () => {
  const ids = approve("fang-2026", "aws-indonesia-2025")
  const steady = adoptionAt("sales", ids, NOW)
  const faded = adoptionAt("sales", ids, NOW, EVIDENCE, { recency: true })
  expect(steady.state).toBe("counted")
  expect(faded.weight).toBeLessThan(steady.weight)
  // The trend never dips only because a later date has no new article.
  const series = adoptionSeries(
    "sales",
    approve("fang-2026", "aws-indonesia-2025", "salesforce-state-of-sales-2026"),
  )
  const signals = series.map((point) => point.reading.signal).filter((v): v is number => v !== null)
  expect(signals).toEqual([...signals].sort((x, y) => x - y))
})

test("the score follows the Engine Spec formula", () => {
  // Two sources dated on the as-of day: recency 1, so the numbers can be checked by hand.
  const items = [
    {
      ...EVIDENCE.find((i) => i.id === "aws-indonesia-2025")!,
      id: "a",
      published: "2026-12-02",
      publisher: "A",
      tier: "peer_reviewed" as const,
      stage: "full_production" as const,
    },
    {
      ...EVIDENCE.find((i) => i.id === "aws-indonesia-2025")!,
      id: "b",
      published: "2026-12-02",
      publisher: "B",
      tier: "consultancy" as const,
      stage: "pilot" as const,
    },
  ]
  const reading = adoptionAt("sales", approve("a", "b"), NOW, items)
  const eff = [1 * 1, 0.6 * 1] // trust x region (Indonesia = 1), recency 1
  const W = eff[0]! + eff[1]!
  const S =
    (eff[0]! * ADOPTION_PARAMS.stage.full_production + eff[1]! * ADOPTION_PARAMS.stage.pilot) / W
  expect(reading.state).toBe("counted")
  expect(reading.signal).toBeCloseTo((S * W) / (W + ADOPTION_PARAMS.shrinkage), 3)
})

test("each point only uses sources published by its date", () => {
  const all = approve(...EVIDENCE.map((item) => item.id))
  const series = adoptionSeries("cs", all)
  expect(series.map((point) => point.label)).toEqual(["2024", "2025", "NOW"])
  // End of 2024 only has the Salesforce Indonesia blog (23 Oct 2024): one publisher.
  expect(series[0]!.reading.publishers).toBe(1)
  expect(series[2]!.reading.publishers).toBeGreaterThan(series[0]!.reading.publishers)
  // A source with no confirmed date never counts.
  const noDates = adoptionAt("sales", approve("telkom-sales-study", "pwc-hopes-fears-2025-id"), NOW)
  expect(noDates.state).toBe("none")
})

test("evidence is tied to the jobs it affects", () => {
  const csOnly = approve("salesforce-indonesia-cs")
  expect(adoptionAt("cs", csOnly, NOW).state).not.toBe("none")
  expect(adoptionAt("sales", csOnly, NOW).state).toBe("none")
  expect(roleKeyForCode("41-3091.00")).toBe("sales")
  expect(roleKeyForCode("15-1252.00")).toBeNull()
  // General evidence applies to every job, including ones the review screen doesn't list.
  expect(adoptionAt(null, approve("aws-indonesia-2025"), NOW).state).toBe("insufficient")
})

test("bands follow the spec thresholds", () => {
  expect(adoptionBand(0.3)).toBe("Emerging")
  expect(adoptionBand(0.35)).toBe("Visible")
  expect(adoptionBand(0.6)).toBe("Widespread")
})

test("the developer dashboard opens on the Curve with trust weights, links and jobs, and nothing approved", () => {
  const html = renderToStaticMarkup(
    createElement(TooltipProvider, null, createElement(DeveloperDashboardPage)),
  )
  expect(html).toContain("Developer dashboard")
  expect(html).toContain("The Curve")
  expect(html).toContain("The Navigator")
  expect(html).toContain("to review")
  expect(html).toContain("Changes exposure")
  expect(html).toContain("Shows adoption")
  expect(html).toContain("Peer-reviewed journal")
  expect(html).toContain("I checked the link")
  expect(html).toContain("https://pubsonline.informs.org/")
  expect(html).toContain("Sales rep")
  expect(html).toContain("No approved evidence")
  expect(html).toContain("Approving here does not change the Curve")
  expect(html).toContain("Page read:")
  expect(html).toContain("no, blocked")
})
