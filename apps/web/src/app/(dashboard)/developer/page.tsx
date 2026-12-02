"use client"

import { useState, type KeyboardEvent } from "react"
import { CurveReviewSection } from "@/components/curve-review-section"
import { NavigatorReviewSection } from "@/components/navigator-review-section"
import { PanelHeading } from "@/components/radar-panel"
import { EVIDENCE } from "@/lib/curve-evidence"
import { useReviewStatus } from "@/lib/curve-review-store"
import { NAVIGATOR_SUGGESTIONS, pendingCount } from "@/lib/navigator-suggestions"
import { cn } from "@/lib/utils"

const TABS = [
  { id: "curve", label: "The Curve" },
  { id: "navigator", label: "The Navigator" },
] as const
type TabId = (typeof TABS)[number]["id"]

export default function DeveloperDashboardPage() {
  const [tab, setTab] = useState<TabId>("curve")
  const [curveStatus, setCurveStatus] = useReviewStatus("curve")
  const [navigatorStatus, setNavigatorStatus] = useReviewStatus("navigator")
  const pending: Record<TabId, number> = {
    curve: EVIDENCE.filter((item) => (curveStatus[item.id] ?? "pending") === "pending").length,
    navigator: pendingCount(NAVIGATOR_SUGGESTIONS, navigatorStatus),
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return
    event.preventDefault()
    const next = TABS[(index + (event.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length]!
    setTab(next.id)
    document.getElementById(`developer-tab-${next.id}`)?.focus()
  }

  return (
    <div className="mx-auto min-w-0 max-w-[1200px] px-5 pb-12 text-foreground">
      <PanelHeading kicker="DEVELOPER / REVIEW" title="Developer dashboard">
        Review what could change the Curve and the Navigator.
      </PanelHeading>

      <div
        role="tablist"
        aria-label="Developer dashboard sections"
        className="mb-6 inline-flex gap-1 rounded-lg border border-border bg-muted p-1"
      >
        {TABS.map((item, index) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`developer-tab-${item.id}`}
            aria-selected={tab === item.id}
            aria-controls={`developer-panel-${item.id}`}
            tabIndex={tab === item.id ? 0 : -1}
            onClick={() => setTab(item.id)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              "flex items-center gap-2 rounded-md px-4 py-2 text-[14px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
              tab === item.id
                ? "bg-background font-medium shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
            <span className="rounded-full border border-border px-2 py-0.5 text-[11px] font-normal">
              {pending[item.id]} to review
            </span>
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`developer-panel-${tab}`} aria-labelledby={`developer-tab-${tab}`}>
        {tab === "curve" ? (
          <CurveReviewSection status={curveStatus} setStatus={setCurveStatus} />
        ) : (
          <NavigatorReviewSection status={navigatorStatus} setStatus={setNavigatorStatus} />
        )}
      </div>
    </div>
  )
}
