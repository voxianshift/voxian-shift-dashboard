import { redirect } from "next/navigation"

// The Curve review is now one section of the developer dashboard. Keep the old address working.
export default function CurveReviewRedirect() {
  redirect("/developer")
}
