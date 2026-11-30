"use client"

import { useState } from "react"
import { ChevronDown } from "lucide-react"
import { guestRequest } from "@/lib/guest-data"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export function MissingRoleRequest({ roleTitle }: { roleTitle: string }) {
  const [saving, setSaving] = useState(false)
  const [emailStatus, setEmailStatus] = useState<"sent" | "demo" | "retry" | null>(null)
  const [error, setError] = useState("")

  return (
    <details className="group mt-4 rounded-xl border bg-card text-card-foreground">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl p-5 font-semibold hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        My role isn’t listed
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 group-open:rotate-180" />
      </summary>
      {emailStatus === "sent" || emailStatus === "demo" ? (
        <p role="status" className="border-t p-5 text-sm">
          {emailStatus === "sent"
            ? "Request saved. Check your inbox for a confirmation."
            : "Request saved. The team has been notified and can follow up if we add your role."}
        </p>
      ) : (
        <form
          method="post"
          className="border-t p-5"
          onSubmit={async (event) => {
            event.preventDefault()
            if (saving) return
            const fields = new FormData(event.currentTarget)
            setSaving(true)
            setError("")
            try {
              const result = await guestRequest("role-requests", "POST", {
                roleTitle: fields.get("roleTitle"),
                email: fields.get("email"),
              })
              setEmailStatus(
                result.emailSent ? "sent" : result.demoEmailRestricted ? "demo" : "retry",
              )
            } catch {
              setError(
                emailStatus === null
                  ? "We couldn’t confirm your request. Try again."
                  : "We couldn’t retry the email. Try again.",
              )
            } finally {
              setSaving(false)
            }
          }}
        >
          <fieldset disabled={saving} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="missing-role-title" className="block text-sm font-medium">
                Job title
              </label>
              <Input
                id="missing-role-title"
                name="roleTitle"
                defaultValue={roleTitle.trim().slice(0, 160)}
                maxLength={160}
                readOnly={emailStatus === "retry"}
                required
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="missing-role-email" className="block text-sm font-medium">
                Email address
              </label>
              <Input
                id="missing-role-email"
                name="email"
                type="email"
                autoComplete="email"
                aria-describedby="missing-role-email-use"
                maxLength={254}
                readOnly={emailStatus === "retry"}
                required
              />
              <p id="missing-role-email-use" className="text-xs text-muted-foreground">
                We’ll use this address to follow up if we add your role.
              </p>
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            {emailStatus === "retry" && (
              <p role="status" className="text-sm">
                Request saved. We couldn’t send the confirmation email yet.
              </p>
            )}
            <Button type="submit">
              {saving
                ? "Submitting…"
                : emailStatus === "retry"
                  ? "Retry email"
                  : "Request this role"}
            </Button>
          </fieldset>
        </form>
      )}
    </details>
  )
}
