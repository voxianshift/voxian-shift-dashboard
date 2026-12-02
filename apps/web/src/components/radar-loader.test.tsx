import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, test, vi } from "vite-plus/test"
import { OnboardingGate } from "./onboarding-gate"
import { PreparingSpace, RadarLoader } from "./radar-loader"

const state = vi.hoisted(() => ({ ready: false, onboardingComplete: false }))
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: () => {} }) }))
vi.mock("@/components/career-profile-provider", () => ({
  useCareerProfile: () => ({ ready: state.ready, onboardingComplete: state.onboardingComplete }),
}))

test("the radar sits on top of the Preparing your space text", () => {
  const html = renderToStaticMarkup(createElement(PreparingSpace))
  const radar = html.indexOf('data-slot="radar-loader"')
  const text = html.indexOf("Preparing your space")
  expect(radar).toBeGreaterThan(-1)
  expect(text).toBeGreaterThan(radar)
})

test("the radar is the same animated loader used after onboarding", () => {
  const html = renderToStaticMarkup(createElement(RadarLoader))
  expect(html).toContain("animate-ping")
  expect(html).toContain("animate-spin")
  expect(html).toContain("motion-reduce:animate-none")
})

test("opening the app shows the radar while the profile loads", () => {
  state.ready = false
  const html = renderToStaticMarkup(
    createElement(OnboardingGate, null, createElement("main", null, "page")),
  )
  expect(html).toContain('data-slot="radar-loader"')
  expect(html).toContain("Preparing your space")
  expect(html).toContain("page")
})

test("a profile that still needs onboarding shows the radar while it redirects", () => {
  state.ready = true
  state.onboardingComplete = false
  const html = renderToStaticMarkup(
    createElement(OnboardingGate, null, createElement("main", null, "page")),
  )
  expect(html).toContain('data-slot="radar-loader"')
  expect(html).not.toContain(">page<")
})

test("a ready profile shows the page without the loader", () => {
  state.ready = true
  state.onboardingComplete = true
  const html = renderToStaticMarkup(
    createElement(OnboardingGate, null, createElement("main", null, "page")),
  )
  expect(html).not.toContain('data-slot="radar-loader"')
  expect(html).toContain("page")
})
