import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, test, vi } from "vite-plus/test"
import { navTitle } from "../lib/nav"
import { DashboardHeader } from "./dashboard-header"

const state = vi.hoisted(() => ({ path: "/insights" }))
vi.mock("next/navigation", () => ({ usePathname: () => state.path }))
vi.mock("@/components/ui/sidebar", () => ({ useSidebar: () => ({ toggleSidebar: () => {} }) }))
vi.mock("@/components/lumi-chat-provider", () => ({
  useLumiChat: () => ({ isOpen: false, toggleOpen: () => {} }),
}))
vi.mock("@/components/theme-toggle", () => ({ ThemeToggle: () => null }))

test("the header has a developer dashboard icon between the DEMO badge and Ask Lumi", () => {
  const html = renderToStaticMarkup(createElement(DashboardHeader))
  expect(html).toContain('aria-label="Developer dashboard"')
  expect(html).toContain('href="/curve-review"')
  const demo = html.indexOf("DEMO")
  const icon = html.indexOf('aria-label="Developer dashboard"')
  const lumi = html.indexOf("Ask Lumi")
  expect(demo).toBeGreaterThan(-1)
  expect(icon).toBeGreaterThan(demo)
  expect(lumi).toBeGreaterThan(icon)
})

test("the developer dashboard page is titled in the header", () => {
  expect(navTitle("/curve-review").title).toBe("Developer dashboard")
  expect(navTitle("/insights").title).toBe("The Curve")
})
