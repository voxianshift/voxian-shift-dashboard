"use client"

import { useState } from "react"
import { Check, ExternalLink, RotateCcw, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { PanelHeading } from "@/components/radar-panel"
import { ADOPTION_DATES, adoptionAt, adoptionBand } from "@/lib/curve-adoption"
import {
  EVIDENCE,
  MIN_PUBLISHERS,
  MIN_WEIGHT,
  REGION_FACTOR,
  ROLES,
  TRUST_TIERS,
  effectiveWeight,
  type EvidenceItem,
  type ReviewStatus,
} from "@/lib/curve-evidence"
import { useReviewStatus } from "@/lib/curve-review-store"
import { eyebrow } from "@/lib/styles"
import { cn } from "@/lib/utils"

const NOW = ADOPTION_DATES[ADOPTION_DATES.length - 1]!.at

const GROUPS = [
  {
    id: "exposure",
    title: "Changes exposure",
    blurb:
      "Evidence that AI can do more of a job's tasks. Approving a source here only flags that job's task scores (μ and σ) for review. A person decides whether to update them, and nothing changes the numbers automatically. Each job's current μ and σ are on its Curve and Meter.",
    items: EVIDENCE.filter((item) => item.kind === "context"),
  },
  {
    id: "adoption",
    title: "Shows adoption",
    blurb:
      "Evidence of AI actually being used. Approved sources feed the adoption line on the Curve. A separate measure from exposure: it is not the share of tasks or employers using AI.",
    items: EVIDENCE.filter((item) => item.kind !== "context"),
  },
] as const

function EvidenceCard({
  item,
  current,
  checked,
  onCheck,
  onSet,
}: {
  item: EvidenceItem
  current: ReviewStatus
  checked: boolean
  onCheck: (value: boolean) => void
  onSet: (value: ReviewStatus) => void
}) {
  const tier = TRUST_TIERS[item.tier]
  const affects =
    item.affects === "all"
      ? ["All jobs (general evidence)"]
      : item.affects.map((id) => ROLES.find((role) => role.id === id)!.name)
  const countsAs =
    item.kind === "adoption"
      ? item.published && item.stage
        ? `Adoption, weight ${effectiveWeight(item).toFixed(2)}`
        : "Adoption, waiting for a confirmed date"
      : item.kind === "context"
        ? "Exposure context"
        : "Commentary, not counted"
  return (
    <li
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

      <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">{item.summary}</p>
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
          <dd>{countsAs}</dd>
        </div>
        {item.stage && (
          <div>
            <dt className="text-muted-foreground">Stage (design value)</dt>
            <dd className="capitalize">{item.stage.replace("_", " ")}</dd>
          </div>
        )}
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
            checked={checked}
            onChange={(event) => onCheck(event.target.checked)}
          />
          I checked the link
        </label>
        <Button
          size="sm"
          disabled={!checked || current === "approved"}
          className="disabled:cursor-not-allowed disabled:opacity-35"
          title={checked ? undefined : "Open the source and tick the box first"}
          onClick={() => onSet("approved")}
        >
          <Check className="size-3.5" /> Approve
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={current === "rejected"}
          onClick={() => onSet("rejected")}
        >
          <X className="size-3.5" /> Reject
        </Button>
        {current !== "pending" && (
          <Button size="sm" variant="ghost" onClick={() => onSet("pending")}>
            <RotateCcw className="size-3.5" /> Reset
          </Button>
        )}
      </div>
    </li>
  )
}

export default function CurveReviewPage() {
  const [status, setStatus] = useReviewStatus()
  const [checked, setChecked] = useState<Record<string, boolean>>({})

  return (
    <div className="mx-auto min-w-0 max-w-[1200px] px-5 pb-12 text-foreground @container/review">
      <PanelHeading kicker="CURVE / EVIDENCE REVIEW" title="Review evidence for the Curve">
        Approve or reject each source before it can count.
      </PanelHeading>

      <p
        className="mb-6 rounded-xl border border-amber-600/40 bg-amber-500/10 px-5 py-4 text-[14px] leading-relaxed"
        role="note"
      >
        Mockup for review. Approving here does not change the exposure on the Curve. It only decides
        which adoption evidence the adoption line uses, and it is saved in this browser. Facts on a
        card were read from the page on 2 Dec 2026 where it says &ldquo;Page read: yes&rdquo;. Still
        open every link and tick &ldquo;I checked the link&rdquo; before you can approve. Trust
        weights and stages are design values.
      </p>

      {GROUPS.map((group) => (
        <section key={group.id} aria-label={group.title} className="mb-10">
          <p className={eyebrow}>{group.title.toUpperCase()}</p>
          <p className="mt-2 max-w-[760px] text-[14px] leading-relaxed text-muted-foreground">
            {group.blurb}
          </p>

          {group.id === "adoption" && (
            <div className="mt-4">
              <p className="text-[13px] text-muted-foreground">
                Adoption evidence today, from the sources you have approved:
              </p>
              <div className="mt-2 grid grid-cols-1 gap-3 @min-[700px]/review:grid-cols-3">
                {ROLES.map((role) => {
                  const reading = adoptionAt(role.id, status, NOW)
                  return (
                    <div key={role.id} className="rounded-xl border border-border bg-card/60 p-4">
                      <p className="text-[15px] font-medium">{role.name}</p>
                      <p className="mt-2 text-[22px] tracking-[-0.5px]">
                        {reading.signal !== null ? reading.signal.toFixed(2) : "No score"}
                      </p>
                      <p className="text-[13px] text-muted-foreground">
                        {reading.state === "counted" && reading.signal !== null
                          ? `${adoptionBand(reading.signal)} · ${reading.publishers} publishers`
                          : reading.state === "insufficient"
                            ? `Provisional, insufficient evidence (weight ${reading.weight.toFixed(2)} of ${MIN_WEIGHT}, ${reading.publishers} publisher${reading.publishers === 1 ? "" : "s"})`
                            : "No approved evidence"}
                      </p>
                    </div>
                  )
                })}
              </div>
              <p className="mt-3 text-[13px] text-muted-foreground">
                Needs at least {MIN_PUBLISHERS} independent publishers and a total weight of{" "}
                {MIN_WEIGHT} to count. Commentary never counts. A source with no confirmed date or
                stage waits until it has one. Evidence is not faded as it ages, so the line does not
                dip just because time passes.
              </p>
            </div>
          )}

          <ul className="mt-5 space-y-4" aria-label={`${group.title}: evidence to review`}>
            {group.items.map((item) => (
              <EvidenceCard
                key={item.id}
                item={item}
                current={status[item.id] ?? "pending"}
                checked={checked[item.id] ?? false}
                onCheck={(value) => setChecked((prev) => ({ ...prev, [item.id]: value }))}
                onSet={(value) => setStatus(item.id, value)}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
