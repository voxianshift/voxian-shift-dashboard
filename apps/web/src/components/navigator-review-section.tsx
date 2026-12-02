"use client"

import { useState } from "react"
import { Check, ExternalLink, RotateCcw, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { ReviewStatus } from "@/lib/curve-evidence"
import {
  KIND_INFO,
  NAVIGATOR_SUGGESTIONS,
  STRATEGY_LABEL,
  jobNames,
  type NavigatorSuggestion,
} from "@/lib/navigator-suggestions"
import { eyebrow } from "@/lib/styles"
import { cn } from "@/lib/utils"

const GROUPS = [
  {
    id: "roles",
    title: "Roles for existing branches",
    blurb:
      "A new role or goal role that would sit on one of the four branches a job already has. Small to add: one entry in the reviewed pathways data.",
    items: NAVIGATOR_SUGGESTIONS.filter((item) => item.kind !== "branch"),
  },
  {
    id: "branches",
    title: "New branches",
    blurb:
      "A whole new direction next to Automate, Hybrid, Pivot and Create. A much bigger change, because the four branches are built into the data format, the canvas layout and the plan.",
    items: NAVIGATOR_SUGGESTIONS.filter((item) => item.kind === "branch"),
  },
] as const

function SuggestionCard({
  item,
  current,
  checked,
  onCheck,
  onSet,
}: {
  item: NavigatorSuggestion
  current: ReviewStatus
  checked: boolean
  onCheck: (value: boolean) => void
  onSet: (value: ReviewStatus) => void
}) {
  const kind = KIND_INFO[item.kind]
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
            {kind.label}
            {item.sample && (
              <span className="ml-2 rounded border border-amber-600/50 px-1.5 py-0.5 text-[11px] text-amber-700 dark:text-amber-400">
                SAMPLE
              </span>
            )}
          </p>
          <h3 className="mt-2 text-[18px] leading-snug">{item.title}</h3>
        </div>
        <span className="rounded-full border border-border px-3 py-1 text-[12px] capitalize">
          {current}
        </span>
      </div>

      <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">{item.why}</p>

      <dl className="mt-4 grid grid-cols-2 gap-3 text-[13px] @min-[700px]/review:grid-cols-4">
        <div>
          <dt className="text-muted-foreground">Offered to</dt>
          <dd>{jobNames(item).join(", ")}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Branch</dt>
          <dd>{item.strategy ? STRATEGY_LABEL[item.strategy] : "A new fifth branch"}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">If approved</dt>
          <dd>{kind.effect}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Effort to ship</dt>
          <dd>{kind.effort}</dd>
        </div>
      </dl>

      <p className="mt-3 text-[13px]">
        <span className="text-muted-foreground">Source: </span>
        {item.source ? (
          <a
            href={item.source.href}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4"
          >
            {item.source.title} ({item.source.publisher})
          </a>
        ) : (
          <span>Not sourced yet (sample)</span>
        )}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {item.source && (
          <Button asChild variant="outline" size="sm">
            <a href={item.source.href} target="_blank" rel="noreferrer">
              Open source <ExternalLink className="size-3.5" />
            </a>
          </Button>
        )}
        <label className="flex items-center gap-2 text-[13px]">
          <input
            type="checkbox"
            checked={checked}
            onChange={(event) => onCheck(event.target.checked)}
          />
          {item.source ? "I checked the link" : "I reviewed this suggestion"}
        </label>
        <Button
          size="sm"
          disabled={!checked || current === "approved"}
          className="disabled:cursor-not-allowed disabled:opacity-35"
          title={checked ? undefined : "Tick the box first"}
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

export function NavigatorReviewSection({
  status,
  setStatus,
}: {
  status: Record<string, ReviewStatus>
  setStatus: (id: string, value: ReviewStatus) => void
}) {
  const [checked, setChecked] = useState<Record<string, boolean>>({})

  return (
    <div className="@container/review">
      <p
        className="mb-6 rounded-xl border border-amber-600/40 bg-amber-500/10 px-5 py-4 text-[14px] leading-relaxed"
        role="note"
      >
        Mockup for review. The suggestions below are samples to show the screen, and they have no
        source yet. Approving here changes nothing in the Navigator, which still reads its fixed,
        reviewed role list, and it is saved in this browser. A real suggestion would need a source,
        and you would tick &ldquo;I checked the link&rdquo; before approving it.
      </p>

      {GROUPS.map((group) => (
        <section key={group.id} aria-label={group.title} className="mb-10">
          <p className={eyebrow}>{group.title.toUpperCase()}</p>
          <p className="mt-2 max-w-[760px] text-[14px] leading-relaxed text-muted-foreground">
            {group.blurb}
          </p>
          <ul className="mt-5 space-y-4" aria-label={`${group.title}: suggestions to review`}>
            {group.items.map((item) => (
              <SuggestionCard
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
