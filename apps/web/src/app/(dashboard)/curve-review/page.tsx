"use client"

import { useState } from "react"
import { Check, ExternalLink, RotateCcw, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { PanelHeading } from "@/components/radar-panel"
import {
  EVIDENCE,
  MIN_PUBLISHERS,
  MIN_WEIGHT,
  REGION_FACTOR,
  ROLES,
  TRUST_TIERS,
  effectiveWeight,
  evidenceForRole,
  type ReviewStatus,
} from "@/lib/curve-evidence"
import { eyebrow } from "@/lib/styles"
import { cn } from "@/lib/utils"

const stateText = {
  none: "No approved evidence",
  insufficient: "Insufficient evidence",
  counted: "Counted",
} as const

export default function CurveReviewPage() {
  const [status, setStatus] = useState<Record<string, ReviewStatus>>({})
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const set = (id: string, value: ReviewStatus) => setStatus((prev) => ({ ...prev, [id]: value }))

  return (
    <div className="mx-auto min-w-0 max-w-[1200px] px-5 pb-12 text-foreground @container/review">
      <PanelHeading kicker="CURVE / EVIDENCE REVIEW" title="Review evidence for the Curve">
        Approve or reject each source before it can count.
      </PanelHeading>

      <p
        className="mb-6 rounded-xl border border-amber-600/40 bg-amber-500/10 px-5 py-4 text-[14px] leading-relaxed"
        role="note"
      >
        Mockup for review. Approving here does not change the Curve yet. Facts on a card were read
        from the page on 2 Dec 2026 where it says &ldquo;Page read: yes&rdquo;. Still open every
        link and tick &ldquo;I checked the link&rdquo; before you can approve. Trust weights are
        design values.
      </p>

      <section aria-label="Evidence per job" className="mb-8">
        <p className={eyebrow}>WHAT APPROVED EVIDENCE ADDS UP TO</p>
        <div className="mt-3 grid grid-cols-1 gap-3 @min-[700px]/review:grid-cols-3">
          {ROLES.map((role) => {
            const result = evidenceForRole(role.id, status)
            return (
              <div key={role.id} className="rounded-xl border border-border bg-card/60 p-4">
                <p className="text-[15px] font-medium">{role.name}</p>
                <p className="mt-2 text-[22px] tracking-[-0.5px]">{result.weight.toFixed(2)}</p>
                <p className="text-[13px] text-muted-foreground">
                  {stateText[result.state]} · {result.sources} publisher
                  {result.sources === 1 ? "" : "s"}
                </p>
              </div>
            )
          })}
        </div>
        <p className="mt-3 text-[13px] text-muted-foreground">
          Needs at least {MIN_PUBLISHERS} independent publishers and a total weight of {MIN_WEIGHT}{" "}
          to count. Commentary and capability studies never count.
        </p>
      </section>

      <ul className="space-y-4" aria-label="Evidence to review">
        {EVIDENCE.map((item) => {
          const current = status[item.id] ?? "pending"
          const tier = TRUST_TIERS[item.tier]
          const counts = item.kind === "adoption"
          const affects =
            item.affects === "all"
              ? ["All jobs (general evidence)"]
              : item.affects.map((id) => ROLES.find((role) => role.id === id)!.name)
          return (
            <li
              key={item.id}
              className={cn(
                "rounded-2xl border bg-card/60 p-5",
                current === "approved" && "border-emerald-600/50",
                current === "rejected" && "border-rose-600/40 opacity-70",
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className={eyebrow}>
                    {item.publisher} · {item.date}
                  </p>
                  <h3 className="mt-2 text-[18px] leading-snug">{item.title}</h3>
                </div>
                <span className="rounded-full border border-border px-3 py-1 text-[12px] capitalize">
                  {current}
                </span>
              </div>

              <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">
                {item.summary}
              </p>
              <p className="mt-1 text-[12px] text-muted-foreground">
                Page read:{" "}
                {item.pageRead === "yes"
                  ? "yes"
                  : item.pageRead === "preprint"
                    ? "preprint only"
                    : "no, blocked"}
              </p>
              {item.caution && (
                <p className="mt-2 text-[13px] leading-relaxed text-amber-700 dark:text-amber-400">
                  Check: {item.caution}
                </p>
              )}

              <dl className="mt-4 grid grid-cols-2 gap-3 text-[13px] @min-[700px]/review:grid-cols-4">
                <div>
                  <dt className="text-muted-foreground">Source type</dt>
                  <dd>{tier.label}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Trust weight</dt>
                  <dd className="flex items-center gap-2">
                    <span className="h-1.5 w-16 rounded-full bg-muted">
                      <span
                        className="block h-1.5 rounded-full bg-cyan-600"
                        style={{ width: `${tier.weight * 100}%` }}
                      />
                    </span>
                    {tier.weight.toFixed(1)}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Region</dt>
                  <dd>
                    {item.region} (×{REGION_FACTOR[item.region]})
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Counts as</dt>
                  <dd>
                    {counts
                      ? `Adoption, weight ${effectiveWeight(item).toFixed(2)}`
                      : item.kind === "context"
                        ? "Exposure context only"
                        : "Commentary, not counted"}
                  </dd>
                </div>
              </dl>

              <p className="mt-3 flex flex-wrap items-center gap-2 text-[13px]">
                <span className="text-muted-foreground">Affects:</span>
                {affects.map((name) => (
                  <span key={name} className="rounded-md bg-muted px-2 py-0.5">
                    {name}
                  </span>
                ))}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button asChild variant="outline" size="sm">
                  <a href={item.href} target="_blank" rel="noreferrer">
                    Open source <ExternalLink className="size-3.5" />
                  </a>
                </Button>
                <label className="flex items-center gap-2 text-[13px]">
                  <input
                    type="checkbox"
                    checked={checked[item.id] ?? false}
                    onChange={(event) =>
                      setChecked((prev) => ({ ...prev, [item.id]: event.target.checked }))
                    }
                  />
                  I checked the link
                </label>
                <Button
                  size="sm"
                  disabled={!checked[item.id] || current === "approved"}
                  className="disabled:cursor-not-allowed disabled:opacity-35"
                  title={checked[item.id] ? undefined : "Open the source and tick the box first"}
                  onClick={() => set(item.id, "approved")}
                >
                  <Check className="size-3.5" /> Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={current === "rejected"}
                  onClick={() => set(item.id, "rejected")}
                >
                  <X className="size-3.5" /> Reject
                </Button>
                {current !== "pending" && (
                  <Button size="sm" variant="ghost" onClick={() => set(item.id, "pending")}>
                    <RotateCcw className="size-3.5" /> Reset
                  </Button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
