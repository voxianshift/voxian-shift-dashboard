import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, test } from "vite-plus/test"
import { NavigatorReviewSection } from "../components/navigator-review-section"
import {
  KIND_INFO,
  NAVIGATOR_SUGGESTIONS,
  STRATEGY_LABEL,
  jobNames,
  pendingCount,
} from "./navigator-suggestions"

test("every suggestion is either a sample with no source or has a real https source", () => {
  for (const item of NAVIGATOR_SUGGESTIONS) {
    if (item.sample) expect(item.source).toBeNull()
    else expect(item.source?.href).toMatch(/^https:\/\//)
  }
  // Nothing here may pass as sourced evidence until a real source is attached.
  expect(NAVIGATOR_SUGGESTIONS.every((item) => item.sample === (item.source === null))).toBe(true)
})

test("the kinds cover a role, a goal role and a whole new branch, with honest effort", () => {
  expect(new Set(NAVIGATOR_SUGGESTIONS.map((item) => item.kind))).toEqual(
    new Set(["role", "goal_role", "branch"]),
  )
  expect(KIND_INFO.branch.effort).toMatch(/Large/)
  expect(KIND_INFO.role.effort).toMatch(/Small/)
})

test("roles join one of the four branches and a new branch has none", () => {
  for (const item of NAVIGATOR_SUGGESTIONS) {
    if (item.kind === "branch") expect(item.strategy).toBeNull()
    else expect(Object.keys(STRATEGY_LABEL)).toContain(item.strategy)
  }
  expect(jobNames(NAVIGATOR_SUGGESTIONS.find((item) => item.kind === "branch")!)).toEqual([
    "All jobs",
  ])
})

test("pending counts drop as suggestions are decided", () => {
  expect(pendingCount(NAVIGATOR_SUGGESTIONS, {})).toBe(NAVIGATOR_SUGGESTIONS.length)
  const first = NAVIGATOR_SUGGESTIONS[0]!.id
  expect(pendingCount(NAVIGATOR_SUGGESTIONS, { [first]: "approved" })).toBe(
    NAVIGATOR_SUGGESTIONS.length - 1,
  )
  expect(pendingCount(NAVIGATOR_SUGGESTIONS, { [first]: "rejected" })).toBe(
    NAVIGATOR_SUGGESTIONS.length - 1,
  )
})

test("the Navigator section labels samples, shows what approving does, and links nothing", () => {
  const html = renderToStaticMarkup(
    createElement(NavigatorReviewSection, { status: {}, setStatus: () => {} }),
  )
  expect(html).toContain("Roles for existing branches")
  expect(html).toContain("New branches")
  expect(html).toContain("SAMPLE")
  expect(html).toContain("Not sourced yet (sample)")
  expect(html).toContain("I reviewed this suggestion")
  expect(html).toContain("A new fifth branch")
  expect(html).toContain("changes nothing in the Navigator")
  // Samples have no source, so there is no link to open.
  expect(html).not.toContain("<a ")
})
