"use client"

import { useEffect, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { useCareerProfile } from "@/components/career-profile-provider"
import { PreparingSpace } from "@/components/radar-loader"

export function OnboardingGate({ children }: { children: ReactNode }) {
  const { ready, onboardingComplete } = useCareerProfile()
  const router = useRouter()
  useEffect(() => {
    if (ready && !onboardingComplete) router.replace("/onboarding")
  }, [ready, onboardingComplete, router])
  if (ready && !onboardingComplete) {
    return <PreparingSpace className="m-auto p-8" />
  }
  return (
    <>
      {!ready && <PreparingSpace className="fixed inset-0 z-50 bg-background" />}
      {children}
    </>
  )
}
