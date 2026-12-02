// Suggestions for the Navigator, shown on the developer dashboard for a person to review.
// These are SAMPLES to show the screen: they have no source, and nothing here changes the live
// Navigator. Today the Navigator's roles come from a fixed, reviewed data file that ships with
// the API, so an approved suggestion is a decision for a person to apply in that file.

import { ROLES, type ReviewStatus, type RoleId } from "./curve-evidence"

export type SuggestionKind = "role" | "goal_role" | "branch"
export type StrategyId = "automate" | "hybrid" | "pivot" | "create"

export const STRATEGY_LABEL: Record<StrategyId, string> = {
  automate: "Automate",
  hybrid: "Hybrid",
  pivot: "Pivot",
  create: "Create",
}

export const KIND_INFO: Record<SuggestionKind, { label: string; effect: string; effort: string }> =
  {
    role: {
      label: "New role",
      effect: "Adds one role card to an existing branch.",
      effort: "Small: one entry in the reviewed pathways data.",
    },
    goal_role: {
      label: "New goal role",
      effect: "Adds a target role that a learning plan can aim at.",
      effort: "Small: one entry plus its learning resources.",
    },
    branch: {
      label: "New branch",
      effect: "Adds a fifth direction next to Automate, Hybrid, Pivot and Create.",
      effort:
        "Large: the four strategies are built into the data format, the canvas layout and the plan.",
    },
  }

export type SuggestionSource = { title: string; publisher: string; href: string }

export type NavigatorSuggestion = {
  id: string
  kind: SuggestionKind
  title: string
  /** The jobs it would be offered to, or "all". */
  jobs: readonly RoleId[] | "all"
  /** The branch it would join. Null for a new branch. */
  strategy: StrategyId | null
  why: string
  /** Where it came from. Null for a sample. A real suggestion needs a source. */
  source: SuggestionSource | null
  sample: boolean
}

export const NAVIGATOR_SUGGESTIONS: readonly NavigatorSuggestion[] = [
  {
    id: "sample-ai-sales-workflow-quality-lead",
    kind: "role",
    title: "AI Sales Workflow Quality Lead",
    jobs: ["sales"],
    strategy: "automate",
    why: "Sample: a role that reviews and tunes AI-assisted selling workflows, a possible next step for someone who already operates them.",
    source: null,
    sample: true,
  },
  {
    id: "sample-ai-escalation-specialist",
    kind: "role",
    title: "AI Escalation Specialist",
    jobs: ["cs"],
    strategy: "hybrid",
    why: "Sample: a role that takes over the cases an AI assistant cannot resolve, keeping the human judgment and relationship work.",
    source: null,
    sample: true,
  },
  {
    id: "sample-head-of-ai-customer-operations",
    kind: "goal_role",
    title: "Head of AI Customer Operations",
    jobs: ["cs"],
    strategy: "create",
    why: "Sample: a target role for someone who wants to lead how a company runs customer service with AI.",
    source: null,
    sample: true,
  },
  {
    id: "sample-coach-branch",
    kind: "branch",
    title: "Coach: help others work with AI",
    jobs: "all",
    strategy: null,
    why: "Sample: a possible fifth direction, training and supporting colleagues as they adopt AI tools.",
    source: null,
    sample: true,
  },
]

export const jobNames = (suggestion: NavigatorSuggestion): string[] =>
  suggestion.jobs === "all"
    ? ["All jobs"]
    : suggestion.jobs.map((id) => ROLES.find((role) => role.id === id)!.name)

export function pendingCount(
  suggestions: readonly NavigatorSuggestion[],
  status: Readonly<Record<string, ReviewStatus>>,
): number {
  return suggestions.filter((suggestion) => (status[suggestion.id] ?? "pending") === "pending")
    .length
}
