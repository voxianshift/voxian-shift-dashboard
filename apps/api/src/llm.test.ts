import { afterEach, expect, test, vi } from "vite-plus/test"
import { completeJson, geminiSchema } from "./llm.ts"

afterEach(() => vi.unstubAllGlobals())

test.each([
  ["gemini-4-hydrogen", { thinkingLevel: "low" }],
  ["gemini-3.8-flash", { thinkingLevel: "low" }],
  ["gemini-2.5-flash", { thinkingBudget: 0 }],
])("%s uses its supported low-latency thinking control", async (model, thinkingConfig) => {
  const fetch = vi.fn().mockResolvedValue(
    Response.json({
      candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }],
    }),
  )
  vi.stubGlobal("fetch", fetch)
  const result = await completeJson(
    { provider: "gemini", label: "Gemini", apiKey: "test-only", model },
    "Return JSON.",
    {},
    { type: "object" },
  )
  expect(result).toBe('{"ok":true}')
  const body = JSON.parse(fetch.mock.calls[0]![1].body)
  expect(body.generationConfig.thinkingConfig).toEqual(thinkingConfig)
})

test("gemini wire schema drops large enums and maxItems but keeps small limits", () => {
  const schema = {
    type: "object",
    properties: {
      strategy: { type: "string", enum: ["a", "b", "c", "d"] },
      resource: { type: "string", enum: ["a", "b", "c", "d", "e"] },
      picks: { type: "array", maxItems: 3, items: { type: "string" } },
      assessments: { type: "array", maxItems: 20, items: { type: "object" } },
    },
    required: ["strategy"],
  }
  expect(geminiSchema(schema)).toEqual({
    type: "object",
    properties: {
      strategy: { type: "string", enum: ["a", "b", "c", "d"] },
      resource: { type: "string" },
      picks: { type: "array", maxItems: 3, items: { type: "string" } },
      assessments: { type: "array", items: { type: "object" } },
    },
    required: ["strategy"],
  })
})
