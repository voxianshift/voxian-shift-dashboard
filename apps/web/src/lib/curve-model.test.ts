import { expect, test } from "vite-plus/test"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { bellPath, curveGeometry, DEFAULT_CURVE_STATS } from "./curve-model"
import {
  EVIDENCE,
  TRUST_TIERS,
  effectiveWeight,
  evidenceForRole,
  type ReviewStatus,
} from "./curve-evidence"
import CurveReviewPage from "../app/(dashboard)/curve-review/page"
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

test("only approved adoption evidence counts, and commentary or exposure studies never do", () => {
  const none: Record<string, ReviewStatus> = {}
  expect(evidenceForRole("sales", none).state).toBe("none")

  const onlyNonCounting: Record<string, ReviewStatus> = {
    "jakarta-post-2025-04-16": "approved",
    "ilo-wp140": "approved",
  }
  expect(evidenceForRole("sales", onlyNonCounting).state).toBe("none")

  const rejected: Record<string, ReviewStatus> = { "fang-2026": "rejected" }
  expect(evidenceForRole("sales", rejected).state).toBe("none")

  const one: Record<string, ReviewStatus> = { "fang-2026": "approved" }
  expect(evidenceForRole("sales", one).state).toBe("insufficient")

  const two: Record<string, ReviewStatus> = {
    "fang-2026": "approved",
    "aws-indonesia-2025": "approved",
  }
  expect(evidenceForRole("sales", two).state).toBe("counted")
})

test("evidence is tied to the jobs it affects", () => {
  const csOnly: Record<string, ReviewStatus> = { "salesforce-indonesia-cs": "approved" }
  expect(evidenceForRole("cs", csOnly).weight).toBeGreaterThan(0)
  expect(evidenceForRole("sales", csOnly).weight).toBe(0)
})

test("the review screen shows trust weights, links and jobs, and starts with nothing approved", () => {
  const html = renderToStaticMarkup(
    createElement(TooltipProvider, null, createElement(CurveReviewPage)),
  )
  expect(html).toContain("Peer-reviewed journal")
  expect(html).toContain("I checked the link")
  expect(html).toContain("https://pubsonline.informs.org/")
  expect(html).toContain("Sales rep")
  expect(html).toContain("No approved evidence")
  expect(html).toContain("Approving here does not change the Curve yet")
  expect(html).toContain("Page read:")
  expect(html).toContain("no, blocked")
})
