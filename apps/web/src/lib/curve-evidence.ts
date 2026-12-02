// Evidence for the Curve review mockup. Nothing here feeds the Curve yet.
// Facts per article were read from the page on 2 Dec 2026 where "pageRead" says so. A person still
// has to open each link and tick "I checked the link" before approving it.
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

// How far the adoption described has progressed (Engine Spec 6.1). Assigned per source as a
// design value and shown on its card, so a person can correct it at review.
export type AdoptionStage = "pilot" | "partial_production" | "full_production"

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
  /** Date it was published (YYYY-MM-DD), or null while the date is still to be confirmed. */
  published: string | null
  /** Design value: how far the adoption described has progressed. Null for non-adoption sources. */
  stage: AdoptionStage | null
  /** Whether the page itself was read on 2 Dec 2026, or only a copy or nothing could be opened. */
  pageRead: "yes" | "preprint" | "no"
}

export const EVIDENCE: readonly EvidenceItem[] = [
  {
    id: "fang-2026",
    published: "2025-10-14",
    stage: "partial_production",
    title:
      "Generative Artificial Intelligence and Sales Productivity: Field Experiments in Online Retail",
    publisher: "Management Science (INFORMS)",
    href: "https://pubsonline.informs.org/doi/10.1287/mnsc.2026.00623",
    date: "Preprint 14 Oct 2025; journal 2026",
    tier: "peer_reviewed",
    region: "GLOBAL",
    kind: "adoption",
    affects: ["sales", "ecom", "cs"],
    summary:
      "Randomized field experiments across seven workflows at a cross-border online retail platform (2023 to 2024), with millions of users. Sales effects ranged from no detectable impact to 16.3%, mostly through higher conversion.",
    caution:
      "The journal page blocks automated access, so this was read from the arXiv preprint; confirm it is published. It studies a retail platform's customer-facing workflows, not human sales reps.",
    pageRead: "preprint",
  },
  {
    id: "ilo-wp140",
    published: "2025-05-20",
    stage: null,
    title: "Generative AI and Jobs: A Refined Global Index of Occupational Exposure",
    publisher: "International Labour Organization",
    href: "https://www.ilo.org/publications/generative-ai-and-jobs-refined-global-index-occupational-exposure",
    date: "20 May 2025",
    tier: "intl_org",
    region: "GLOBAL",
    kind: "context",
    affects: "all",
    summary:
      "Working paper that refines the global measure of occupational exposure to generative AI by combining task-level data, expert input and AI model predictions. It is where each role's μ and σ come from.",
    caution: "Exposure is potential, not adoption, so it never enters the adoption score.",
    pageRead: "yes",
  },
  {
    id: "salesforce-state-of-sales-2026",
    published: "2026-02-03",
    stage: "partial_production",
    title: "Salesforce Announces State of Sales Report for 2026",
    publisher: "Salesforce",
    href: "https://www.salesforce.com/news/stories/state-of-sales-report-announcement-2026/",
    date: "3 Feb 2026",
    tier: "vendor",
    region: "GLOBAL",
    kind: "adoption",
    affects: ["sales"],
    summary:
      "Survey of 4,050 sales professionals: 87% of sales organizations use some form of AI, and 54% of sellers say they have used AI agents, with nearly 9 in 10 planning to by 2027.",
    caution: "Published by a vendor that sells AI products; the figures are self-reported.",
    pageRead: "yes",
  },
  {
    id: "salesforce-indonesia-cs",
    published: "2024-10-23",
    stage: "partial_production",
    title: "AI is Leading the Charge in Indonesia's Customer Service Transformation",
    publisher: "Salesforce Asia Pacific blog",
    href: "https://www.salesforce.com/ap/blog/ai-is-leading-the-charge-in-indonesias-customer-service-transformation/",
    date: "23 Oct 2024",
    tier: "vendor",
    region: "ID",
    kind: "adoption",
    affects: ["cs"],
    summary:
      "From Salesforce's State of Service report: 57% of Indonesian organisations are fully implementing customer service AI, against a global average of 49%, and 29% are exploring or experimenting.",
    caution: "Vendor blog from 2024, so older than the other sources.",
    pageRead: "yes",
  },
  {
    id: "telkom-sales-study",
    published: null,
    stage: "pilot",
    title:
      "Adoption of AI Tools and Its Perceived Impact on Sales Workforce Productivity: A Preliminary Exploratory Study",
    publisher: "Atlantis Press (author at PT Telkom Indonesia)",
    href: "https://www.atlantis-press.com/article/126026859.pdf",
    date: "Date to confirm",
    tier: "working_paper",
    region: "ID",
    kind: "adoption",
    affects: ["sales"],
    summary:
      "Survey of 12 account managers and officers at one Telkom Indonesia unit. Perceived work efficiency averaged 4.00 out of 5, and perceived impact on revenue and targets 3.35 out of 5.",
    caution:
      "Only 12 respondents, written by a Telkom employee about their own unit, and the authors say it is not for statistical generalisation.",
    pageRead: "yes",
  },
  {
    id: "aws-indonesia-2025",
    published: "2025-08-07",
    stage: "partial_production",
    title:
      "New AWS Research shows strong AI adoption momentum in Indonesia, with startups outpacing large enterprises in innovation",
    publisher: "Amazon Web Services press release",
    href: "https://press.aboutamazon.com/aws/2025/8/new-aws-research-shows-strong-ai-adoption-momentum-in-indonesia-with-startups-outpacing-large-enterprises-in-innovation",
    date: "7 Aug 2025",
    tier: "vendor",
    region: "ID",
    kind: "adoption",
    affects: "all",
    summary:
      "AI adoption among Indonesian businesses grew 47% year on year. Only 21% of AI-adopting large enterprises use AI to create new products or services, against 34% of startups, and 57% name a lack of digital skills as the main barrier.",
    caution:
      "Company press release for a survey it commissioned (1,000 business leaders); general business evidence, not about one job.",
    pageRead: "yes",
  },
  {
    id: "pwc-hopes-fears-2025-id",
    published: null,
    stage: null,
    title: "Hopes and Fears 2025: Indonesia",
    publisher: "PwC Indonesia",
    href: "https://www.pwc.com/id/en/publications/consulting/hopes-and-fears-2025-indonesia.pdf",
    date: "2025",
    tier: "consultancy",
    region: "ID",
    kind: "adoption",
    affects: "all",
    summary: "Workforce survey, Indonesia edition. The findings still have to be read at review.",
    caution: "The site blocked automated access, so nothing on this card was read from the page.",
    pageRead: "no",
  },
  {
    id: "jakarta-post-2025-04-16",
    published: "2025-04-16",
    stage: null,
    title: "How Indonesian enterprises can lead and scale AI adoption",
    publisher: "The Jakarta Post",
    href: "https://www.thejakartapost.com/business/2025/04/17/how-indonesian-enterprises-can-lead-and-scale-ai-adoption",
    date: "16 Apr 2025",
    tier: "media",
    region: "ID",
    kind: "commentary",
    affects: "all",
    summary:
      "Opinion-style piece in the Companies section arguing Indonesia is well placed to benefit from AI and that enterprises should integrate AI agents into daily operations.",
    caution:
      "Commentary never counts towards the adoption score, whatever its weight. No sponsored label was found on the page.",
    pageRead: "yes",
  },
]

export type ReviewStatus = "pending" | "approved" | "rejected"

// Fewer than 2 independent publishers, or a total weight under 0.3, is "insufficient" (Engine Spec 6.2).
export const MIN_WEIGHT = 0.3
export const MIN_PUBLISHERS = 2

export function effectiveWeight(item: EvidenceItem): number {
  return Math.round(TRUST_TIERS[item.tier].weight * REGION_FACTOR[item.region] * 100) / 100
}
