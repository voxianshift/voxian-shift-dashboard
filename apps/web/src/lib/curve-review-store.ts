"use client"

import { useCallback, useEffect, useState } from "react"
import type { ReviewStatus } from "./curve-evidence"

const KEY = "voxian-curve-review-v1"

// Source ids approved as part of the product itself, so every viewer sees them. Add an id here
// only after a person has opened its link and checked it. Empty until then.
export const RECORDED_APPROVALS: readonly string[] = []

type Statuses = Record<string, ReviewStatus>

const recorded = (): Statuses =>
  Object.fromEntries(RECORDED_APPROVALS.map((id) => [id, "approved" as const]))

function readSaved(): Statuses {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== "object" || parsed === null) return {}
    const out: Statuses = {}
    for (const [id, value] of Object.entries(parsed)) {
      if (value === "approved" || value === "rejected") out[id] = value
    }
    return out
  } catch {
    // Browser storage is a per-viewer convenience only; the page works without it.
    return {}
  }
}

/** Review statuses: approvals recorded in the product, plus this browser's own choices. */
export function useReviewStatus(): [Statuses, (id: string, value: ReviewStatus) => void] {
  const [status, setStatus] = useState<Statuses>(recorded)

  useEffect(() => {
    setStatus({ ...readSaved(), ...recorded() })
  }, [])

  const set = useCallback((id: string, value: ReviewStatus) => {
    setStatus((previous) => {
      const next = { ...previous }
      if (value === "pending") delete next[id]
      else next[id] = value
      try {
        window.localStorage.setItem(KEY, JSON.stringify(next))
      } catch {
        /* Not saved; the choice still applies on this page. */
      }
      return next
    })
  }, [])

  return [status, set]
}
