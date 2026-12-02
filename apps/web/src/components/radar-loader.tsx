import { Radio, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

/** The animated radar used while the app prepares your workspace (at start and after onboarding). */
export function RadarLoader({
  icon: Icon = Radio,
  className,
}: {
  icon?: LucideIcon
  className?: string
}) {
  // The pulsing halo grows to twice the circle's size, so the outer box is twice as big (size-40
  // against size-20) and keeps the halo clear of any text next to it.
  return (
    <div
      data-slot="radar-loader"
      aria-hidden="true"
      className={cn("mx-auto grid size-40 place-items-center", className)}
    >
      <div className="relative size-20">
        <span className="absolute inset-0 animate-ping rounded-full bg-foreground/10 motion-reduce:animate-none" />
        <span className="absolute inset-2 rounded-full border border-foreground/20" />
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-foreground motion-reduce:animate-none [animation-duration:1.4s]" />
        <Icon className="absolute inset-0 m-auto size-7" strokeWidth={1.5} />
      </div>
    </div>
  )
}

/** "Preparing your space…" with the radar on top of the text. */
export function PreparingSpace({ className }: { className?: string }) {
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col items-center justify-center gap-4 text-muted-foreground",
        className,
      )}
    >
      <RadarLoader />
      <p>Preparing your space…</p>
    </div>
  )
}
