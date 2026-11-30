import { randomBytes } from "node:crypto"
import { expect, test, vi } from "vite-plus/test"
import { commitmentSchema, emptyProfile, type ProfileState } from "@voxian/shared"
import { buildApp } from "./app.ts"
import { createGuestStore, type GuestStore } from "./guest-store.ts"
import { createOccupationCatalogue } from "./occupation-catalogue.ts"

const state: ProfileState = {
  profile: {
    ...emptyProfile,
    preferredName: "Guest",
    occupations: ["15-1252.00"],
    primaryOccupation: "15-1252.00",
    hours: "1–3 hours",
    timeline: "Next 3 months",
  },
  confirmed: true,
  onboardingComplete: true,
  skipped: ["anxieties"],
}
const commitment = commitmentSchema.parse({
  version: 1,
  pathId: "hybrid",
  direction: "Work with AI",
  role: "Platform Engineer",
  sprint: true,
  hours: "1–3 hours",
  timeOfDay: "morning",
  days: "weekdays",
  startDate: "2026-10-19",
  completed: ["2026-10-19"],
  shortSessions: true,
  plan: {
    provider: "test",
    plan: {
      summary: "Personal plan",
      firstStep: "Learn",
      phases: [
        {
          title: "Learn",
          days: "D1–D30",
          focus: "Practice",
          actions: ["Build"],
          deliverable: "Demo",
          flightPlan: [{ days: "D1–D15", focus: "Try" }],
        },
      ],
    },
  },
})

function memoryStore(): GuestStore {
  const profiles = new Map<string, ProfileState>()
  const plans = new Map<string, typeof commitment>()
  return {
    profile: async (owner) => profiles.get(owner) ?? null,
    saveProfile: vi.fn(async (owner, next) => {
      profiles.set(owner, next)
      return next
    }),
    commitment: async (owner) => plans.get(owner) ?? null,
    saveCommitment: async (owner, next) => {
      if (next) plans.set(owner, next)
      else plans.delete(owner)
    },
    saveRoleRequest: vi.fn(async (request) => ({
      ...request,
      emailBatchId: "test-batch",
      emailSent: false,
      teamEmailSent: false,
    })),
    acceptRoleRequestEmails: vi.fn(async () => {}),
    reset: async (owner, scope) => {
      profiles.delete(owner)
      if (scope === "all") plans.delete(owner)
    },
    close: async () => {},
  }
}

test("guest routes persist profile and plan by cookie, validate input, and isolate guests", async () => {
  const store = memoryStore()
  const app = buildApp({ guestStore: store })
  const cookie = `voxian_chat=${"a".repeat(43)}`
  const headers = { cookie, origin: "http://localhost:3000" }
  try {
    const first = await app.inject({ url: "/guest/profile" })
    expect(first.headers["set-cookie"]).toContain("HttpOnly")
    expect(first.headers["cache-control"]).toBe("no-store")
    expect(first.json()).toEqual({ state: null })
    expect(
      (await app.inject({ method: "PUT", url: "/guest/profile", payload: state })).statusCode,
    ).toBe(401)
    expect(
      (
        await app.inject({
          method: "PUT",
          url: "/guest/profile",
          headers: { ...headers, origin: "https://other.example" },
          payload: state,
        })
      ).statusCode,
    ).toBe(403)
    expect(
      (
        await app.inject({
          method: "PUT",
          url: "/guest/profile",
          headers,
          payload: { ...state, profile: { ...state.profile, hours: "x".repeat(801) } },
        })
      ).statusCode,
    ).toBe(400)
    expect(
      (await app.inject({ method: "PUT", url: "/guest/profile", headers, payload: state }))
        .statusCode,
    ).toBe(200)
    expect((await app.inject({ url: "/guest/profile", headers })).json()).toEqual({ state })
    expect(
      (
        await app.inject({
          url: "/guest/profile",
          headers: { cookie: `voxian_chat=${"b".repeat(43)}` },
        })
      ).json(),
    ).toEqual({ state: null })
    expect(
      (
        await app.inject({
          method: "PUT",
          url: "/guest/commitment",
          headers,
          payload: { ...commitment, completed: ["2026-02-30"] },
        })
      ).statusCode,
    ).toBe(400)
    expect(
      (await app.inject({ method: "PUT", url: "/guest/commitment", headers, payload: commitment }))
        .statusCode,
    ).toBe(200)
    expect((await app.inject({ url: "/guest/commitment", headers })).json()).toEqual({ commitment })
    expect(
      (await app.inject({ method: "DELETE", url: "/guest/state?scope=profile", headers }))
        .statusCode,
    ).toBe(204)
    expect((await app.inject({ url: "/guest/profile", headers })).json()).toEqual({ state: null })
    expect((await app.inject({ url: "/guest/commitment", headers })).json()).toEqual({ commitment })
    expect(
      (await app.inject({ method: "DELETE", url: "/guest/state?scope=all", headers })).statusCode,
    ).toBe(204)
    expect((await app.inject({ url: "/guest/commitment", headers })).json()).toEqual({
      commitment: null,
    })
  } finally {
    await app.close()
  }
})

test("missing roles save validated contact details without returning the email", async () => {
  vi.stubEnv("RESEND_API_KEY", "")
  const store = memoryStore()
  const saveRoleRequest = vi.spyOn(store, "saveRoleRequest")
  const app = buildApp({ guestStore: store })
  const post = (payload: Record<string, string>, cookie?: string) =>
    app.inject({
      method: "POST",
      url: "/guest/role-requests",
      headers: { "user-agent": "Mozilla/5.0", ...(cookie && { cookie }) },
      payload,
    })
  const cookie = `voxian_chat=${"a".repeat(43)}`
  const request = { roleTitle: "  Textile repair technician  ", email: "guest@example.invalid" }
  try {
    expect((await post(request)).statusCode).toBe(401)
    expect((await post({ ...request, email: "invalid" }, cookie)).statusCode).toBe(400)
    expect(saveRoleRequest).not.toHaveBeenCalled()
    const saved = await post(request, cookie)
    expect(saved.statusCode).toBe(200)
    expect(saved.json()).toEqual({ emailSent: false })
    expect(saved.headers["cache-control"]).toBe("no-store")
    expect(saveRoleRequest).toHaveBeenCalledExactlyOnceWith({
      ...request,
      roleTitle: "Textile repair technician",
    })
  } finally {
    await app.close()
    vi.unstubAllEnvs()
  }
})

test("role requests retry an unsuccessful email batch and skip batches Resend already accepted", async () => {
  vi.stubEnv("RESEND_API_KEY", "test-key")
  vi.stubEnv("RESEND_FROM_EMAIL", "Voxian Shift <notifications@example.invalid>")
  vi.stubEnv("ROLE_REQUEST_TEAM_EMAIL", "team@example.invalid")
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(Response.json({}, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ data: [{ id: "team-id" }, { id: "guest-id" }] }))
  vi.stubGlobal("fetch", fetch)
  const store = memoryStore()
  const payload = { roleTitle: "Textile repair technician", email: "guest@example.invalid" }
  const saved = { ...payload, emailBatchId: "test-batch", emailSent: false, teamEmailSent: false }
  vi.spyOn(store, "saveRoleRequest").mockResolvedValue(saved)
  const acceptEmails = vi.spyOn(store, "acceptRoleRequestEmails").mockImplementation(async () => {
    saved.emailSent = true
  })
  const app = buildApp({ guestStore: store })
  const post = () =>
    app.inject({
      method: "POST",
      url: "/guest/role-requests",
      headers: { "user-agent": "Mozilla/5.0", cookie: `voxian_chat=${"a".repeat(43)}` },
      payload,
    })
  try {
    expect((await post()).json()).toEqual({ emailSent: false })
    expect(acceptEmails).not.toHaveBeenCalled()
    expect((await post()).json()).toEqual({ emailSent: true })
    expect((await post()).json()).toEqual({ emailSent: true })
    expect(acceptEmails).toHaveBeenCalledExactlyOnceWith("test-batch", true)
    expect(fetch).toHaveBeenCalledTimes(2)
    const [url, init] = fetch.mock.calls[1]!
    expect(url).toBe("https://api.resend.com/emails/batch")
    expect(new Headers(init!.headers).get("Idempotency-Key")).toBe("role-request/test-batch")
    expect(fetch.mock.calls[0]![1]!.body).toBe(init!.body)
    expect(JSON.parse(init!.body as string)).toEqual([
      expect.objectContaining({
        to: ["team@example.invalid"],
        text: expect.stringContaining(payload.email),
      }),
      expect.objectContaining({
        to: [payload.email],
        text: expect.stringContaining(payload.roleTitle),
      }),
    ])
  } finally {
    await app.close()
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  }
})

test("Resend demo notifies the account inbox once and can confirm the request after a sender upgrade", async () => {
  vi.stubEnv("RESEND_API_KEY", "test-key")
  vi.stubEnv("RESEND_FROM_EMAIL", "Voxian Shift <onboarding@resend.dev>")
  vi.stubEnv("ROLE_REQUEST_TEAM_EMAIL", "team@example.invalid")
  const fetch = vi.fn<typeof globalThis.fetch>().mockImplementation(async () => {
    return Response.json({ data: [{ id: "single-message" }] })
  })
  vi.stubGlobal("fetch", fetch)
  const store = memoryStore()
  const payload = { roleTitle: "Textile repair technician", email: "guest@example.invalid" }
  const saved = { ...payload, emailBatchId: "test-batch", emailSent: false, teamEmailSent: false }
  vi.spyOn(store, "saveRoleRequest").mockResolvedValue(saved)
  vi.spyOn(store, "acceptRoleRequestEmails").mockImplementation(async (_id, requesterEmailSent) => {
    saved.teamEmailSent = true
    saved.emailSent ||= requesterEmailSent
  })
  const app = buildApp({ guestStore: store })
  const post = () =>
    app.inject({
      method: "POST",
      url: "/guest/role-requests",
      headers: { "user-agent": "Mozilla/5.0", cookie: `voxian_chat=${"a".repeat(43)}` },
      payload,
    })
  try {
    expect((await post()).json()).toEqual({ emailSent: false, demoEmailRestricted: true })
    expect((await post()).json()).toEqual({ emailSent: false, demoEmailRestricted: true })
    expect(fetch).toHaveBeenCalledTimes(1)
    vi.stubEnv("RESEND_FROM_EMAIL", "notifications@example.invalid")
    expect((await post()).json()).toEqual({ emailSent: true })
    expect(fetch).toHaveBeenCalledTimes(2)
    const outgoing = fetch.mock.calls.map(([, init]) => ({
      key: new Headers(init!.headers).get("Idempotency-Key"),
      recipients: JSON.parse(init!.body as string).map((mail: { to: string[] }) => mail.to),
    }))
    expect(outgoing).toEqual([
      { key: "role-request/test-batch/team", recipients: [["team@example.invalid"]] },
      { key: "role-request/test-batch/requester", recipients: [[payload.email]] },
    ])
  } finally {
    await app.close()
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  }
})

test("guest storage failures report unavailable instead of successful saves", async () => {
  const store = memoryStore()
  store.saveProfile = async () => {
    throw new Error("Database offline")
  }
  const app = buildApp({ guestStore: store })
  try {
    const result = await app.inject({
      method: "PUT",
      url: "/guest/profile",
      headers: { cookie: `voxian_chat=${"a".repeat(43)}` },
      payload: state,
    })
    expect(result.statusCode).toBe(503)
    expect(result.body).not.toContain("Database offline")
  } finally {
    await app.close()
  }
})

test.skipIf(!process.env.TEST_DATABASE_URL)(
  "Postgres restores full guest state across connections, keeps role selection atomic, and resets only this owner",
  async () => {
    const url = process.env.TEST_DATABASE_URL!
    const owner = randomBytes(32).toString("hex")
    const other = randomBytes(32).toString("hex")
    const first = createGuestStore(url)
    try {
      await first.saveProfile(owner, {
        ...state,
        profile: {
          ...state.profile,
          cvContext: {
            confidence: 0.9,
            reviewed: true,
            jobTitles: ["Software Developer"],
            skills: ["TypeScript"],
            keywords: ["TypeScript"],
            workHistory: [
              {
                title: "Software Developer",
                employerContext: "software team",
                duties: ["Build applications"],
              },
            ],
          },
        },
      })
      await first.saveCommitment(owner, commitment)
      await first.saveProfile(other, {
        ...state,
        profile: { ...state.profile, preferredName: "Other guest" },
      })
      await first.saveCommitment(other, commitment)
    } finally {
      await first.close()
    }
    const reopened = createGuestStore(url)
    const catalogue = createOccupationCatalogue(url)
    try {
      expect(await reopened.profile(owner)).toMatchObject(state)
      expect((await reopened.profile(owner))?.profile.cvContext?.keywords).toEqual(["TypeScript"])
      await reopened.saveProfile(owner, {
        ...state,
        profile: { ...state.profile, cvContext: null },
      })
      expect((await reopened.profile(owner))?.profile.cvContext).toBeNull()
      expect(await reopened.commitment(owner)).toEqual(commitment)
      expect((await catalogue.selections(owner)).primaryOccupation).toBe("15-1252.00")
      await expect(
        reopened.saveProfile(owner, {
          ...state,
          profile: {
            ...state.profile,
            occupations: ["99-9999.99"],
            primaryOccupation: "99-9999.99",
          },
        }),
      ).rejects.toThrow()
      expect((await reopened.profile(owner))?.profile.primaryOccupation).toBe("15-1252.00")
      expect((await catalogue.selections(owner)).primaryOccupation).toBe("15-1252.00")
      await reopened.reset(owner, "profile")
      expect(await reopened.profile(owner)).toBeNull()
      expect((await catalogue.selections(owner)).occupations).toEqual([])
      expect(await reopened.commitment(owner)).toEqual(commitment)
      await reopened.reset(owner, "all")
      expect(await reopened.commitment(owner)).toBeNull()
      expect((await reopened.profile(other))?.profile.preferredName).toBe("Other guest")
      expect(await reopened.commitment(other)).toEqual(commitment)
    } finally {
      await reopened.reset(owner, "all")
      await reopened.reset(other, "all")
      await reopened.close()
      await catalogue.close()
    }
  },
)
