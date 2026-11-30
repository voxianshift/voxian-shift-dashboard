import { z } from "zod"

const batchResponse = z.object({ data: z.array(z.object({ id: z.string().min(1) })) })

export async function sendRoleRequestEmails(request: {
  emailBatchId: string
  roleTitle: string
  email: string
  teamEmailSent: boolean
}) {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  const from = process.env.RESEND_FROM_EMAIL?.trim()
  const team = process.env.ROLE_REQUEST_TEAM_EMAIL?.trim()
  if (!apiKey || !from || !team) return null

  const sendConfirmation =
    !/@resend\.dev>?$/i.test(from) || request.email.toLowerCase() === team.toLowerCase()
  const emails = []
  if (!request.teamEmailSent)
    emails.push({
      from,
      to: [team],
      subject: "New Voxian Shift role request",
      text: `Requested role: ${request.roleTitle}\nRequester email: ${request.email}\n\nContact this requester if we add the role.`,
    })
  if (sendConfirmation)
    emails.push({
      from,
      to: [request.email],
      subject: "We received your Voxian Shift role request",
      text: `Thanks for requesting “${request.roleTitle}”. We’ll email you if we add this role.\n\nThe Voxian Shift team`,
    })
  if (!emails.length) return false

  const key = `role-request/${request.emailBatchId}`
  const idempotencyKey = !sendConfirmation
    ? `${key}/team`
    : request.teamEmailSent
      ? `${key}/requester`
      : key

  const response = await fetch("https://api.resend.com/emails/batch", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    signal: AbortSignal.timeout(5_000),
    body: JSON.stringify(emails),
  })
  if (!response.ok) throw new Error(`Resend rejected the batch (HTTP ${response.status})`)
  if (batchResponse.parse(await response.json()).data.length !== emails.length)
    throw new Error("Resend did not accept all messages in the batch")
  return sendConfirmation
}
