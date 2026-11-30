"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import {
  CircleCheckIcon,
  CircleXIcon,
  InfoIcon,
  TriangleAlertIcon,
  Loader2Icon,
} from "lucide-react"

const filledIcon = "size-4 [&>:first-child]:stroke-none"

const Toaster = ({ position = "bottom-right", ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      position={position}
      className="toaster group max-md:data-[y-position=bottom]:bottom-[calc(4rem_+_env(safe-area-inset-bottom))]!"
      icons={{
        success: (
          <CircleCheckIcon className={`${filledIcon} fill-success stroke-success-foreground`} />
        ),
        error: (
          <CircleXIcon className={`${filledIcon} fill-destructive stroke-destructive-foreground`} />
        ),
        warning: (
          <TriangleAlertIcon className={`${filledIcon} fill-warning stroke-warning-foreground`} />
        ),
        info: (
          <InfoIcon
            className={`${filledIcon} fill-info stroke-info-foreground dark:stroke-background`}
          />
        ),
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "text-[14px]",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
