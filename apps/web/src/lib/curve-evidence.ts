// Evidence for the Curve review mockup. Nothing here feeds the Curve yet.
// Facts per article come from search-result summaries, not from reading the page: each one must
// be opened and checked by a person before it is approved ("checked" in the review screen).
// Trust weights are design values, marked as such, and are reviewed by a person.

export type TrustTier =
  | "peer_reviewed"
  | "intl_org"
  | "working_paper"
  | "consultancy"
  | "vendor"
  | "media"
export type Region = "ID" | "ASEAN" | "APAC" | "GLOBAL"
// "adoption" can count towards the adoption signal. "context" (a capability study) and
// "commentary" never do (Engine Spec 6).
export type EvidenceKind = "adoption" | "context" | "commentary"

// Design values. The vendor weight (0.3) is the Engine Spec's vendor-claim reliability.
export const TRUST_TIERS: Record<TrustTier, { label: string; weight: number }> = {
  peer_reviewed: { label: "Peer-reviewed journal", weight: 1 },
  intl_org: { label: "International organisation", weight: 0.9 },
  working_paper: { label: "Working paper or proceedings", weight: 0.7 },
  consultancy: { label: "Consultancy or independent survey", weight: 0.6 },
  vendor: { label: "Company or vendor publication", weight: 0.3 },
  media: { label: "News media or commentary", weight: 0.2 },
}

// Engine Spec v0.1, 6.1: how close to Indonesia the evidence is.
export const REGION_FACTOR: Record<Region, number> = { ID: 1, ASEAN: 0.7, APAC: 0.5, GLOBAL: 0.3 }

export const ROLES = [
  { id: "sales", name: "Sales rep" },
  { id: "cs", name: "Customer service rep" },
  { id: "ecom", name: "E-commerce coordinator" },
] as const
export type RoleId = (typeof ROLES)[number]["id"]

export type EvidenceItem = {
  id: string
  title: string
  publisher: string
  href: string
  date: string
  tier: TrustTier
  region: Region
  kind: EvidenceKind
  /** Roles it affects; "all" means general business evidence for every role. */
  affects: readonly RoleId[] | "all"
  summary: string
  /** A caution a reviewer should read before approving. */
  caution?: string
}

export const EVIDENCE: readonly EvidenceItem[] = [
  {
    id: "fang-2026",
    title:
      "Generative Artificial Intelligence and Sales Productivity: Field Experiments in Online Retail",
    publisher: "Management Science (INFORMS)",
    href: "https://pubsonline.informs.org/doi/10.1287/mnsc.2026.00623",
    date: "2026, online",
    tier: "peer_reviewed",
    region: "GLOBAL",
    kind: "adoption",
    affects: ["sales", "ecom", "cs"],
    summary:
      "Seven randomized field experiments on a large cross-border e-commerce platform (Sept 2023 to June 2024). Effects ranged from no detectable impact to 16.3%.",
    caution:
      "It studies customer-facing workflows in online retail, not human sales reps directly.",
  },
  {
    id: "ilo-wp140",
    title: "Generative AI and Jobs: A Refined Global Index of Occupational Exposure",
    publisher: "International Labour Organization (with NASK)",
    href: "https://www.ilo.org/publications/generative-ai-and-jobs-refined-global-index-occupational-exposure",
    date: "May 2025",
    tier: "intl_org",
    region: "GLOBAL",
    kind: "context",
    affects: "all",
    summary:
      "The source of every role's μ and σ. About one in four workers hold jobs with some GenAI exposure; most jobs are likely to be transformed, not eliminated.",
    caution: "Exposure is potential, not adoption, so it never enters the adoption score.",
  },
  {
    id: "salesforce-state-of-sales-2026",
    title: "State of Sales Report 2026",
    publisher: "Salesforce",
    href: "https://www.salesforce.com/news/stories/state-of-sales-report-announcement-2026/",
    date: "Survey Aug to Sep 2025",
    tier: "vendor",
    region: "GLOBAL",
    kind: "adoption",
    affects: ["sales"],
    summary:
      "Survey of 4,050 sales professionals: about 87% of sales organisations use some AI and 54% of sellers have used AI agents.",
    caution: "Published by a vendor that sells AI products; self-reported figures.",
  },
  {
    id: "salesforce-indonesia-cs",
    title: "AI is Leading the Charge in Indonesia's Customer Service Transformation",
    publisher: "Salesforce Asia Pacific blog",
    href: "https://www.salesforce.com/ap/blog/ai-is-leading-the-charge-in-indonesias-customer-service-transformation/",
    date: "Date to confirm",
    tier: "vendor",
    region: "ID",
    kind: "adoption",
    affects: ["cs"],
    summary:
      "Reports 57% of Indonesian organisations fully implementing customer service AI, against a global average of 49%.",
    caution: "Vendor blog; check the survey behind the figure.",
  },
  {
    id: "telkom-sales-study",
    title:
      "Exploratory study of AI tool adoption in a Telkom Indonesia regional sales unit (exact title to confirm)",
    publisher: "Atlantis Press (type to confirm)",
    href: "https://www.atlantis-press.com/article/126026859.pdf",
    date: "Date to confirm",
    tier: "working_paper",
    region: "ID",
    kind: "adoption",
    affects: ["sales"],
    summary:
      "Looks at AI tool adoption and its perceived effect on sales workforce productivity at one Indonesian company.",
    caution: "Only the setup was visible when it was found. Read the findings before approving.",
  },
  {
    id: "aws-indonesia-2025",
    title:
      "New AWS research shows strong AI adoption momentum in Indonesia, with startups outpacing large enterprises",
    publisher: "Amazon Web Services press release",
    href: "https://press.aboutamazon.com/aws/2025/8/new-aws-research-shows-strong-ai-adoption-momentum-in-indonesia-with-startups-outpacing-large-enterprises-in-innovation",
    date: "Aug 2025",
    tier: "vendor",
    region: "ID",
    kind: "adoption",
    affects: "all",
    summary:
      "Finds most Indonesian businesses are not yet using AI's most advanced uses, with a skills gap named as the main barrier.",
    caution: "Company press release; general business evidence, not about one job.",
  },
  {
    id: "pwc-hopes-fears-2025-id",
    title: "Hopes and Fears 2025: Indonesia",
    publisher: "PwC Indonesia",
    href: "https://www.pwc.com/id/en/publications/consulting/hopes-and-fears-2025-indonesia.pdf",
    date: "2025",
    tier: "consultancy",
    region: "ID",
    kind: "adoption",
    affects: "all",
    summary: "Workforce survey, Indonesia edition. The findings still have to be read at review.",
    caution: "Only the title was visible when it was found.",
  },
  {
    id: "jakarta-post-2025-04-17",
    title: "How Indonesian enterprises can lead and scale AI adoption",
    publisher: "The Jakarta Post",
    href: "https://www.thejakartapost.com/business/2025/04/17/how-indonesian-enterprises-can-lead-and-scale-ai-adoption",
    date: "17 Apr 2025",
    tier: "media",
    region: "ID",
    kind: "commentary",
    affects: "all",
    summary: "News-site piece on how enterprises can scale AI adoption.",
    caution: "Commentary never counts towards the adoption score, whatever its weight.",
  },
]

export type ReviewStatus = "pending" | "approved" | "rejected"

export type RoleEvidence = {
  weight: number
  sources: number
  state: "none" | "insufficient" | "counted"
}

// Engine Spec 6.2: effective weight = trust x region (recency is added when dates are confirmed).
// Fewer than 2 independent publishers, or weight under 0.3, is "insufficient".
export const MIN_WEIGHT = 0.3
export const MIN_PUBLISHERS = 2

export function effectiveWeight(item: EvidenceItem): number {
  return Math.round(TRUST_TIERS[item.tier].weight * REGION_FACTOR[item.region] * 100) / 100
}

export function evidenceForRole(
  role: RoleId,
  status: Readonly<Record<string, ReviewStatus>>,
): RoleEvidence {
  const used = EVIDENCE.filter(
    (item) =>
      status[item.id] === "approved" &&
      item.kind === "adoption" &&
      (item.affects === "all" || item.affects.includes(role)),
  )
  if (used.length === 0) return { weight: 0, sources: 0, state: "none" }
  const weight = Math.round(used.reduce((sum, item) => sum + effectiveWeight(item), 0) * 100) / 100
  const sources = new Set(used.map((item) => item.publisher)).size
  return {
    weight,
    sources,
    state: weight < MIN_WEIGHT || sources < MIN_PUBLISHERS ? "insufficient" : "counted",
  }
}
