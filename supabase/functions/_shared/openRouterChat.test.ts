import { describe, expect, it } from "vitest";
import { openRouterChatRequest, parseOpenRouterChatCompletion } from "./openRouterChat";

const valid = {
  choices: [{ finish_reason: "stop", message: { content: JSON.stringify({
    reply: "How many staff use the system?", source_ids: ["pricing"],
    managed_service: false, plan_help: true, handoff: false,
  }) } }],
};

describe("OpenRouter chat adapter", () => {
  it("requires JSON schema support from the configured model and provider", () => {
    const request = openRouterChatRequest("openai/gpt-4.1-mini", "Use approved facts.", [{ role: "user", text: "Which plan?" }]);
    expect(request.model).toBe("openai/gpt-4.1-mini");
    expect(request.provider).toEqual({ require_parameters: true });
    expect(request.response_format).toMatchObject({ type: "json_schema", json_schema: { strict: true } });
    expect(request.max_tokens).toBe(650);
    expect(request.messages[0].role).toBe("system");
    expect(request.messages[1]).toEqual({ role: "user", content: "Which plan?" });
  });

  it("keeps the schema requirement when the model changes", () => {
    const request = openRouterChatRequest("other/structured-model", "Use approved facts.", []);
    expect(request.provider.require_parameters).toBe(true);
    expect(request.response_format.json_schema.schema.required).toEqual([
      "reply", "source_ids", "managed_service", "plan_help", "handoff",
    ]);
  });

  it("accepts a complete, validated JSON response", () => {
    expect(parseOpenRouterChatCompletion(valid)).toEqual({
      reply: "How many staff use the system?", source_ids: ["pricing"],
      managed_service: false, plan_help: true, handoff: false,
    });
  });

  it("rejects truncated and invalid model output before it reaches product logic", () => {
    expect(() => parseOpenRouterChatCompletion({ choices: [{ ...valid.choices[0], finish_reason: "length" }] })).toThrow();
    expect(() => parseOpenRouterChatCompletion({ choices: [{ finish_reason: "stop", message: { content: '{"reply":"hi"}' } }] })).toThrow();
    expect(() => parseOpenRouterChatCompletion({ choices: [{ finish_reason: "stop", message: { content: "not JSON" } }] })).toThrow();
  });
});
