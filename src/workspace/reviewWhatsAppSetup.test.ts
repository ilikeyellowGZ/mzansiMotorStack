import { beforeEach, describe, expect, it, vi } from "vitest";
import { reviewWhatsAppSetup } from "./reviewWhatsAppSetup";

const db = vi.hoisted(() => ({
  rpc: vi.fn(), from: vi.fn(), select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn(),
}));
vi.mock("../lib/config", () => ({ getProductionClient: () => db }));
const dealership = { id: "alpha", name: "Fixture Autos", onboarding_status: "active" };

describe("dealership WhatsApp setup review", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    db.rpc.mockResolvedValue({ data: true });
    for (const method of [db.from, db.select, db.eq]) method.mockReturnValue(db);
    db.maybeSingle.mockResolvedValue({ data: dealership });
  });

  it("scopes both reads to the selected dealership and never starts opt-in", async () => {
    expect(await reviewWhatsAppSetup("alpha")).toEqual({
      organizationId: "alpha", organizationName: "Fixture Autos",
      connection: "unconfigured", canOptIn: false, canSend: false,
    });
    expect(db.rpc).toHaveBeenCalledExactlyOnceWith("is_organization_manager", { p_organization_id: "alpha" });
    expect(db.from).toHaveBeenCalledExactlyOnceWith("organizations");
    expect(db.select).toHaveBeenCalledExactlyOnceWith("id,name,onboarding_status");
    expect(db.eq).toHaveBeenCalledExactlyOnceWith("id", "alpha");
  });

  it("cannot infer connection, service eligibility or opt-in from other fields", async () => {
    db.maybeSingle.mockResolvedValue({ data: {
      ...dealership, authorization_status: "authorized", preferred_contact_channel: "whatsapp",
      whatsapp_marketing_opt_in: true, consent_to_contact: true, canSend: true,
      optedIn: true, connection: "connected", unrestricted: "untrusted",
    } });
    expect(await reviewWhatsAppSetup("alpha")).toEqual({
      organizationId: "alpha", organizationName: "Fixture Autos",
      connection: "unconfigured", canOptIn: false, canSend: false,
    });
  });

  it("never falls back to another organization", async () => {
    await expect(reviewWhatsAppSetup("beta")).rejects.toThrow("Workspace unavailable");
    expect(db.eq).toHaveBeenCalledWith("id", "beta");
  });

  it("requires an explicit organization", async () => {
    await expect(reviewWhatsAppSetup(" ")).rejects.toThrow();
    expect(db.rpc).not.toHaveBeenCalled();
  });

  it.each([
    { data: false }, { data: null }, { data: "true" }, { data: true, error: { code: "42501" } },
  ])("rejects a denied, malformed or failed membership response %#", async response => {
    db.rpc.mockResolvedValue(response);
    await expect(reviewWhatsAppSetup("alpha")).rejects.toThrow("Manager access unavailable");
    expect(db.from).not.toHaveBeenCalled();
  });

  it.each([
    { data: null }, { data: { ...dealership, onboarding_status: "closed" } },
    { data: { ...dealership, onboarding_status: "awaiting_payment_setup" } },
    { data: dealership, error: { code: "42501" } },
  ])("fails closed when the workspace is unavailable %#", async response => {
    db.maybeSingle.mockResolvedValue(response);
    await expect(reviewWhatsAppSetup("alpha")).rejects.toThrow("Workspace unavailable");
  });

  it("does not cache a successful role check across reviews", async () => {
    await reviewWhatsAppSetup("alpha");
    db.rpc.mockResolvedValue({ data: false });
    await expect(reviewWhatsAppSetup("alpha")).rejects.toThrow("Manager access unavailable");
    expect(db.from).toHaveBeenCalledOnce();
  });
});
