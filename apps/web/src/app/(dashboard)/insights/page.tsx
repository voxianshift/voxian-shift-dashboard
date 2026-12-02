"use client"

import { useState } from "react"
import Link from "next/link"
import {
  ArrowRight,
  ArrowUpRight,
  ChartNoAxesCombined,
  ExternalLink,
  Fingerprint,
  Lightbulb,
} from "lucide-react"
import { baselineIdForOccupation, iloGradient, ILO_GRADIENTS, taskStats } from "@voxian/shared"
import { useCareerProfile } from "@/components/career-profile-provider"
import { useIscoMeter } from "@/hooks/use-isco-meter"
import { adoptionBand, adoptionSeries, roleKeyForCode } from "@/lib/curve-adoption"
import {
  bellPath,
  CURVE_X,
  curveGeometry,
  DEFAULT_CURVE_STATS,
  percentToY,
  type CurveStats,
} from "@/lib/curve-model"
import { useReviewStatus } from "@/lib/curve-review-store"
import { occupationModels } from "@/lib/occupations"
import { Button } from "@/components/ui/button"
import { PanelHeading } from "@/components/radar-panel"
import { eyebrow } from "@/lib/styles"
import { cn } from "@/lib/utils"

const scenarios = [
  {
    id: "augmentation",
    name: "People + AI",
    label: "Augmentation",
    color: "#eab308",
    headline: "AI assists. People decide.",
    detail: "AI handles routine work. People review outputs and resolve exceptions.",
    signals: ["AI-assisted workflows", "Human quality checks", "People handle complex cases"],
    action: "Test one AI workflow. Track time saved and errors.",
  },
  {
    id: "autonomy",
    name: "More automation",
    label: "Autonomy",
    color: "#ef4444",
    headline: "Tools run more of the workflow.",
    detail: "AI completes multi-step work. People set limits and handle failures.",
    signals: ["Multi-step automation", "Clear human handoffs", "Failure and recovery tracking"],
    action: "Map one process. Define when a person takes over.",
  },
  {
    id: "japac",
    name: "Regional JAPAC",
    label: "Regional JAPAC Context",
    color: "#a855f7",
    headline: "Relationships slow full replacement.",
    detail:
      "Relationship-based commerce in Southeast Asia dampens full replacement. Hybrid models, with people handling empathy and trust, stay common in enterprise deployments.",
    signals: [
      "People own client relationships",
      "AI supports, people sign off",
      "Trust shapes adoption pace",
    ],
    action: "List the client or stakeholder moments in your work that rely on trust.",
  },
] as const

// Curve geometry follows the approved mockup (v2.4.1): 800x240 canvas, 2024 to 2028.
const GRID = [
  [20, "100%"],
  [75, "75%"],
  [130, "50%"],
  [185, "25%"],
] as const

const evidence = [
  {
    date: "AUG 2023",
    title: "AI changes tasks.",
    text: "ILO research on task automation and augmentation.",
    href: "https://www.ilo.org/publications/generative-ai-and-jobs-global-analysis-potential-effects-job-quantity-and",
    source: "ILO · Working Paper 96",
  },
  {
    date: "MAY 2025",
    title: "Global AI exposure",
    text: "ILO–NASK’s updated task-exposure index.",
    href: "https://www.ilo.org/resource/news/one-four-jobs-risk-being-transformed-genai-new-ilo%E2%80%93nask-global-index-shows",
    source: "ILO–NASK · 2025 index",
  },
]

export default function InsightsPage() {
  const { profile } = useCareerProfile()
  const [selected, setSelected] = useState(0)
  const scenario = scenarios[selected]!
  const role = profile.occupationNames[profile.primaryOccupation] || profile.currentWork
  // Same role source as the Meter: a bundled demo baseline, or the ILO task scores for the role.
  const demoRole = occupationModels.find(
    (model) => model.id === baselineIdForOccupation(profile.primaryOccupation),
  )
  const catalogueCode = /^\d{2}-\d{4}\.\d{2}$/.test(profile.primaryOccupation)
    ? profile.primaryOccupation
    : ""
  const isco = useIscoMeter(
    catalogueCode,
    profile.occupationNames[catalogueCode] ?? "",
    !demoRole && !!catalogueCode,
  )
  const tasks = demoRole?.tasks ?? (isco && isco !== "missing" ? isco.tasks : undefined)
  const ownStats: CurveStats | undefined =
    tasks && tasks.length > 0 ? taskStats(tasks.map((t) => t.exposure)) : undefined
  const stats = ownStats ?? DEFAULT_CURVE_STATS
  const geometry = curveGeometry(stats)
  // Adoption evidence from the sources a person approved on the review screen (a separate measure).
  const [reviewed] = useReviewStatus()
  const adoptionXs = [CURVE_X.y2024, geometry.past.y2025.x, CURVE_X.now]
  const adoptionPoints = adoptionSeries(
    roleKeyForCode(profile.primaryOccupation),
    reviewed,
  ).flatMap((point, index) =>
    point.reading.signal === null
      ? []
      : [{ x: adoptionXs[index]!, y: percentToY(point.reading.signal * 100), ...point }],
  )
  const adoptionLine = adoptionPoints
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
    .join(" ")
  const lastAdoption = adoptionPoints[adoptionPoints.length - 1]
  const shape = geometry.scenarios[scenario.id]
  const gradient = iloGradient(stats.mean, stats.sd)
  const years = [
    [80, "2024"],
    [geometry.past.y2025.x, "2025 (ILO)"],
    [420, "NOW (2026)"],
    [760, "2028"],
  ] as const
  return (
    <div className="@container/curve min-w-0 bg-background text-foreground min-h-[calc(100dvh-48px)]">
      <div className="mx-auto max-w-[1200px] px-5 pb-10 @min-[850px]/curve:px-10">
        <PanelHeading kicker="02 / THE CURVE" title="Three possible futures">
          Select a curve to explore your next move.
        </PanelHeading>
        <div className="mb-7 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card/60 px-5 py-4 text-[15px]">
          <span className="flex items-center gap-2">
            <Fingerprint className="size-4 text-cyan-700 dark:text-cyan-400" />
            {role ? role : "Future of work"}
          </span>
          <Link
            href="/meter"
            className="flex items-center gap-2 text-cyan-700 dark:text-cyan-400 hover:text-brand-ink"
          >
            Your Meter <ArrowUpRight className="size-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-6 @min-[960px]/curve:grid-cols-[minmax(0,1fr)_280px]">
          <section
            className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card/60"
            aria-labelledby="curve-title"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 px-6 pt-6">
              <div>
                <p className={eyebrow}>POSSIBLE FUTURES</p>
                <h2 id="curve-title" className="mt-2 text-[22px] font-medium tracking-[-0.5px]">
                  How work could change
                </h2>
              </div>
            </div>
            <div className="overflow-x-auto px-5 pt-6 pb-2">
              <svg
                viewBox="0 0 800 252"
                role="group"
                aria-label={`${scenario.label} scenario to 2028. Conceptual change in work, not a measured forecast or probability.`}
                className="w-full overflow-visible"
              >
                <text
                  x="12"
                  y="120"
                  textAnchor="middle"
                  transform="rotate(-90 12 120)"
                  fill="currentColor"
                  opacity=".6"
                  fontSize="12"
                  fontFamily="monospace"
                >
                  Task exposure to AI (%)
                </text>
                {GRID.map(([y, label]) => (
                  <g key={label}>
                    <line
                      x1="50"
                      y1={y}
                      x2="780"
                      y2={y}
                      stroke="currentColor"
                      strokeOpacity=".15"
                      strokeDasharray="4"
                    />
                    <text
                      x="40"
                      y={y + 4}
                      textAnchor="end"
                      fill="currentColor"
                      opacity=".55"
                      fontSize="14"
                      fontFamily="monospace"
                    >
                      {label}
                    </text>
                  </g>
                ))}
                <line
                  x1="420"
                  y1="10"
                  x2="420"
                  y2="210"
                  stroke="#06b6d4"
                  strokeWidth="2"
                  strokeDasharray="3 3"
                />
                <path
                  d={geometry.past.path}
                  fill="none"
                  stroke="#06b6d4"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <path d={geometry.past.band} fill="#06b6d4" fillOpacity=".15" aria-hidden="true" />
                <path d={shape.band} fill={scenario.color} fillOpacity=".2" aria-hidden="true" />
                {scenarios.map((item, index) => (
                  <g
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Focus ${item.name}`}
                    aria-pressed={index === selected}
                    className="cursor-pointer outline-none focus-visible:outline-2 focus-visible:outline-ring"
                    onClick={() => setSelected(index)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault()
                        setSelected(index)
                      }
                    }}
                  >
                    <path
                      d={geometry.scenarios[item.id].path}
                      fill="none"
                      stroke="transparent"
                      strokeWidth="18"
                      pointerEvents="stroke"
                    />
                    <path
                      d={geometry.scenarios[item.id].path}
                      fill="none"
                      stroke={item.color}
                      strokeWidth={index === selected ? 3.5 : 1.5}
                      strokeOpacity={index === selected ? 1 : 0.5}
                      strokeDasharray={index === selected ? "5 5" : "2 2"}
                      pointerEvents="none"
                    />
                  </g>
                ))}
                {adoptionPoints.length > 1 && (
                  <path
                    d={adoptionLine}
                    fill="none"
                    stroke="#cbd5e1"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeDasharray={lastAdoption?.reading.state === "counted" ? undefined : "4 4"}
                    aria-hidden="true"
                  />
                )}
                {adoptionPoints.map((point) => (
                  <circle
                    key={point.label}
                    cx={point.x}
                    cy={point.y}
                    r="4.5"
                    fill={point.reading.state === "counted" ? "#cbd5e1" : "var(--background)"}
                    stroke="#cbd5e1"
                    strokeWidth="2"
                  />
                ))}
                {lastAdoption && (
                  <text
                    x={lastAdoption.x - 8}
                    y={lastAdoption.y < 200 ? lastAdoption.y + 17 : lastAdoption.y - 12}
                    textAnchor="end"
                    fill="#cbd5e1"
                    fontSize="12"
                    fontFamily="monospace"
                  >
                    Adoption evidence {lastAdoption.reading.signal!.toFixed(2)}
                    {lastAdoption.reading.state === "counted" ? "" : " (provisional)"}
                  </text>
                )}
                <circle cx="760" cy={shape.end.y} r="6" fill={scenario.color} />
                <circle
                  cx={geometry.past.start.x}
                  cy={geometry.past.start.y}
                  r="5"
                  fill="#06b6d4"
                />
                <circle
                  cx={geometry.past.y2025.x}
                  cy={geometry.past.y2025.y}
                  r="5"
                  fill="#06b6d4"
                />
                <circle
                  cx={geometry.now.x}
                  cy={geometry.now.y}
                  r="7"
                  fill="var(--background)"
                  stroke="#06b6d4"
                  strokeWidth="4"
                  aria-label="You are here in 2026"
                />
                <text
                  textAnchor="end"
                  x="410"
                  y={geometry.now.y - 14}
                  fill="#06b6d4"
                  fontSize="13"
                  fontFamily="monospace"
                  fontWeight="bold"
                >
                  You are here
                </text>
                {years.map(([x, label]) => (
                  <text
                    key={label}
                    x={x}
                    y="244"
                    textAnchor="middle"
                    fill={x === 420 ? "#06b6d4" : "currentColor"}
                    opacity={x === 420 ? 1 : 0.6}
                    fontSize="14"
                    fontFamily="monospace"
                    fontWeight={x === 420 ? "bold" : "normal"}
                  >
                    {label}
                  </text>
                ))}
              </svg>
            </div>
            <div className="mx-5 mb-4 grid gap-4 rounded-xl border border-border bg-muted/40 p-4 @min-[640px]/curve:grid-cols-[minmax(0,260px)_1fr]">
              <svg
                viewBox="0 0 240 96"
                role="img"
                aria-label={`Spread of task exposure for this role: mean ${stats.mean.toFixed(2)}, spread ${stats.sd.toFixed(2)}`}
                className="w-full"
              >
                <path d={`${bellPath(stats)} L 240 80 L 0 80 Z`} fill="#06b6d4" fillOpacity=".15" />
                <path d={bellPath(stats)} fill="none" stroke="#06b6d4" strokeWidth="2" />
                <line x1="0" y1="80" x2="240" y2="80" stroke="currentColor" strokeOpacity=".3" />
                <line
                  x1={stats.mean * 240}
                  y1="4"
                  x2={stats.mean * 240}
                  y2="80"
                  stroke="currentColor"
                  strokeDasharray="3 3"
                />
                <text
                  x="0"
                  y="93"
                  fontSize="11"
                  fill="currentColor"
                  opacity=".6"
                  fontFamily="monospace"
                >
                  0 (safe)
                </text>
                <text
                  x="240"
                  y="93"
                  fontSize="11"
                  fill="currentColor"
                  opacity=".6"
                  fontFamily="monospace"
                  textAnchor="end"
                >
                  1 (exposed)
                </text>
              </svg>
              <div className="text-[13px] leading-relaxed text-muted-foreground">
                <p className="font-medium text-foreground">
                  Task exposure for this role: μ {stats.mean.toFixed(2)} · σ {stats.sd.toFixed(2)} ·{" "}
                  {ILO_GRADIENTS[gradient as keyof typeof ILO_GRADIENTS]
                    ? gradient.startsWith("G")
                      ? `Gradient ${gradient.slice(1)}`
                      : gradient
                    : gradient}
                </p>
                <p className="mt-1">
                  {ownStats
                    ? "From the ILO task scores for your role. The shaded band, before and after NOW, is plus or minus σ."
                    : "Example role shown until your role's ILO task scores load. The shaded band, before and after NOW, is plus or minus σ."}{" "}
                  Past and future lines are simulated for this demo from μ and σ.
                </p>
                <p className="mt-2">
                  <span className="font-medium text-foreground">Adoption evidence line:</span>{" "}
                  {lastAdoption
                    ? `a separate measure from exposure, from sources a person approved. ${
                        lastAdoption.reading.state === "counted"
                          ? `${adoptionBand(lastAdoption.reading.signal!)} today.`
                          : "Provisional, because there is not enough evidence yet."
                      } It is not the share of tasks or employers using AI.`
                    : "none yet, because no adoption evidence has been approved for this job."}{" "}
                  <Link href="/curve-review" className="underline underline-offset-4">
                    Review the evidence
                  </Link>
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 px-6 pb-5" aria-label="Explore a scenario">
              {scenarios.map((item, index) => (
                <Button
                  key={item.id}
                  variant="outline"
                  aria-pressed={selected === index}
                  onClick={() => setSelected(index)}
                  className={cn(
                    "min-h-10 text-[14px]",
                    index === selected && "border-brand bg-brand-tint",
                  )}
                >
                  <span className="size-2 rounded-full" style={{ background: item.color }} />
                  {item.name}
                </Button>
              ))}
            </div>
            <p className="border-t border-border bg-muted/60 px-6 py-4 text-[13px] leading-relaxed text-muted-foreground">
              Illustrative scenarios, not measured trends or personal forecasts. Colors show change
              intensity, not job-loss probability.
            </p>
          </section>
          <aside className="flex flex-col justify-between rounded-2xl border border-border bg-card/60 p-6">
            <div>
              <p className={eyebrow}>WHAT RESEARCH SAYS</p>
              <p className="mt-6 text-[58px] font-[450] leading-none tracking-[-3px] text-cyan-700 dark:text-cyan-400">
                1 in 4
              </p>
              <p className="mt-4 text-[16px] leading-relaxed">
                jobs worldwide are potentially exposed to generative AI.
              </p>
              <p className="mt-4 text-[14px] leading-relaxed text-muted-foreground">
                ILO–NASK, 2025 · Exposure does not mean job loss.
              </p>
            </div>
            <a
              href={evidence[1]!.href}
              target="_blank"
              rel="noreferrer"
              className="mt-7 inline-flex items-center gap-2 text-[14px] underline underline-offset-4"
            >
              ILO findings <ExternalLink className="size-3.5" />
            </a>
          </aside>
        </div>
        <section
          className="mt-6 grid grid-cols-1 gap-8 rounded-2xl border border-border bg-card/40 p-5 @min-[760px]/curve:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] @min-[760px]/curve:p-7"
          aria-live="polite"
        >
          <div>
            <p className={eyebrow}>SCENARIO / {scenario.label.toUpperCase()}</p>
            <h2 className="mt-3 text-[27px] leading-tight tracking-[-0.7px]">
              {scenario.headline}
            </h2>
            <p className="mt-4 text-[16px] leading-relaxed text-muted-foreground">
              {scenario.detail}
            </p>
            <h3 className="mt-6 text-[15px] font-medium">Watch for</h3>
            <ul className="mt-3 space-y-2 text-[15px] text-muted-foreground">
              {scenario.signals.map((signal) => (
                <li className="flex items-start gap-3" key={signal}>
                  <span
                    className="mt-2 size-1.5 shrink-0 rounded-full"
                    style={{ background: scenario.color }}
                  />
                  {signal}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col justify-between rounded-2xl border border-border bg-muted p-6">
            <div>
              <Lightbulb className="size-5 text-brand-deep" />
              <p className="mt-3 text-[13px] tracking-[1px] text-muted-foreground">TRY THIS</p>
              <p className="mt-3 text-[18px] leading-relaxed">{scenario.action}</p>
            </div>
            <Link
              href="/roadmap/canvas"
              className="mt-6 flex items-center justify-between gap-4 border-t pt-4 text-[15px]"
            >
              Explore strategies
              <ArrowRight className="size-4 shrink-0" />
            </Link>
          </div>
        </section>
        <section className="mt-10 pb-4">
          <div className="mb-5 flex items-center gap-3">
            <ChartNoAxesCombined className="size-5 text-brand-deep" />
            <h2 className="text-[23px] tracking-[-0.5px]">Sources</h2>
          </div>
          <div className="grid grid-cols-1 gap-5 @min-[700px]/curve:grid-cols-2">
            {evidence.map((item) => (
              <a
                key={item.date}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className="group rounded-2xl border border-border bg-card/60 p-6 transition-colors hover:border-cyan-700/60 focus-visible:outline-2 focus-visible:outline-ring"
              >
                <p className={eyebrow}>
                  {item.date} / {item.source}
                </p>
                <h3 className="mt-4 flex justify-between gap-3 text-[20px] leading-snug">
                  {item.title}
                  <ArrowUpRight className="size-4 shrink-0" />
                </h3>
                <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                  {item.text}
                </p>
              </a>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
