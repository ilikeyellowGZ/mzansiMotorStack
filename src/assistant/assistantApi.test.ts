import { beforeEach, describe, expect, it, vi } from "vitest";
import { askAssistant, saveAssistantSetupChoices, submitEnquiry, type SetupChoices } from "./assistantApi";

const session = vi.hoisted(() => vi.fn());
vi.mock("../lib/config", () => ({
  getClerkAccessToken: session,
  hasSupabaseConfig: true,
  supabaseUrl: "https://service.test/",
  supabasePublishableKey: undefined,
}));

const choices: SetupChoices = {
  noWebsite: true, websiteUrl: "", instagram: "", facebook: "",
  setupMethod: "online", websiteService: false,
};
const send = vi.fn<typeof fetch>();

describe("assistant request wiring", () => {
  beforeEach(() => {
    session.mockReset().mockResolvedValue(null);
    send.mockReset();
    vi.stubGlobal("fetch", send);
    return () => { vi.unstubAllGlobals(); };
  });

  it("uses the function route even when the service URL ends with a slash", async () => {
    send.mockResolvedValue(Response.json({ text: "Sample reply" }));
    await askAssistant([{ role: "user", text: "Compare plans" }], "/pricing");
    expect(String(send.mock.calls[0][0])).toBe("https://service.test/functions/v1/motorstack-assistant");
  });

  it("sends only recent chat text and omits authorization for anonymous visitors", async () => {
    send.mockResolvedValue(Response.json({ text: "Sample reply", sources: [
      { href: "/pricing", title: "Pricing" }, { href: "https://elsewhere.test", title: "Other" },
    ] }));
    const result = await askAssistant(Array.from({ length: 14 }, (_, i) => ({ role: "user", text: String(i) })), "/");
    const [, init] = send.mock.calls[0];
    expect(init?.method).toBe("POST");
    expect(Object.keys(init?.headers ?? {})).toEqual(["Content-Type", "apikey"]);
    const body = JSON.parse(String(init?.body));
    expect(body.messages).toHaveLength(12);
    expect(body.messages[0].text).toBe("2");
    expect(result.sources).toEqual([{ href: "/pricing", title: "Pricing" }]);
  });

  it("uses one session lookup for the authorization check and the setup save", async () => {
    session.mockResolvedValueOnce(true);
    send.mockResolvedValue(Response.json({ saved: true, currentStep: 3 }));
    await saveAssistantSetupChoices(choices);
    expect(session).toHaveBeenCalledOnce();
    expect(send.mock.calls[0][1]?.headers).toHaveProperty("Authorization");
  });

  it("blocks anonymous setup saves before fetch", async () => {
    await expect(saveAssistantSetupChoices(choices)).rejects.toThrow("Sign in");
    expect(send).not.toHaveBeenCalled();
  });

  it("requires the matching receipt before confirming a public contact submission", async () => {
    const enquiry = {
      requestId: "sample-id", kind: "other" as const, name: "Sample", email: "a@example.test",
      phone: "+27 000 000 000", dealership: "Sample dealer", summary: "Test only",
    };
    send.mockResolvedValueOnce(Response.json({ status: "received", requestId: "different" }))
      .mockResolvedValueOnce(Response.json({ status: "received", requestId: enquiry.requestId }));
    await expect(submitEnquiry(enquiry)).rejects.toThrow("not confirmed");
    await expect(submitEnquiry(enquiry)).resolves.toMatchObject({ status: "received" });
    for (const [, init] of send.mock.calls) {
      expect(JSON.parse(String(init?.body))).toEqual({ action: "enquiry", ...enquiry });
    }
  });

  it("passes through an actionable function error", async () => {
    send.mockResolvedValue(Response.json({ error: "Chat unavailable" }, { status: 503 }));
    await expect(askAssistant([{ role: "user", text: "Hello" }], "/")).rejects.toThrow("Chat unavailable");
  });
});
