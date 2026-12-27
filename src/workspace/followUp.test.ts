import { beforeEach, describe, expect, it, vi } from "vitest";
import { followUpTime, loadFollowUp, saveFollowUp, type FollowUp } from "./followUp";

const db = vi.hoisted(() => ({
  from: vi.fn(), select: vi.fn(), eq: vi.fn(), is: vi.fn(), single: vi.fn(), update: vi.fn(),
}));
vi.mock("../lib/config", () => ({ getProductionClient: () => db }));

const lead: FollowUp = {
  organization_id: "tenant-a", id: "example", preferred_contact_channel: null,
  updated_at: "2026-12-20T08:00:00Z", follow_up_at: null,
};

describe("manual lead follow-ups", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    for (const step of [db.from, db.select, db.eq, db.is, db.update]) step.mockReturnValue(db);
    db.single.mockResolvedValue({ data: lead });
  });

  it("reads only the selected non-archived lead and no message history or contact details", async () => {
    await expect(loadFollowUp("tenant-a", "example")).resolves.toEqual(lead);
    expect(db.from).toHaveBeenCalledWith("leads");
    expect(db.select).toHaveBeenCalledWith("id,organization_id,updated_at,preferred_contact_channel,follow_up_at");
    expect(db.eq.mock.calls).toEqual([["organization_id", "tenant-a"], ["id", "example"]]);
    expect(db.is).toHaveBeenCalledWith("archived_at", null);
  });

  it("rejects an unrelated row even when the request succeeds", async () => {
    await expect(loadFollowUp("tenant-b", "example")).rejects.toThrow("unavailable");
    await expect(loadFollowUp("tenant-a", "different")).rejects.toThrow("unavailable");
  });

  it.each(["whatsapp", "sms"])("records %s and a SAST date without changing consent or sending", async channel => {
    await saveFollowUp("tenant-a", lead, channel, "2027-01-01T00:30");
    expect(db.from).toHaveBeenCalledExactlyOnceWith("leads");
    expect(db.update).toHaveBeenCalledExactlyOnceWith({
      preferred_contact_channel: channel,
      follow_up_at: "2026-12-31T22:30:00.000Z",
    });
    expect(db.eq.mock.calls).toEqual([
      ["organization_id", "tenant-a"], ["id", "example"], ["updated_at", lead.updated_at],
    ]);
    expect(db.is).toHaveBeenCalledWith("archived_at", null);
  });

  it("preserves sub-minute precision when only the channel changes", async () => {
    const previous = { ...lead, follow_up_at: "2026-12-31T22:30:55.919Z" };
    const time = followUpTime(previous.follow_up_at);
    expect(time).toBe("2027-01-01T00:30");
    await saveFollowUp("tenant-a", previous, "sms", time);
    expect(db.update).toHaveBeenCalledExactlyOnceWith({ preferred_contact_channel: "sms" });
  });

  it("clears a date independently of the recorded preference", async () => {
    const previous = { ...lead, preferred_contact_channel: "whatsapp", follow_up_at: lead.updated_at };
    await saveFollowUp("tenant-a", previous, "whatsapp", "");
    expect(db.update).toHaveBeenCalledExactlyOnceWith({ follow_up_at: null });
  });

  it("performs no write for unchanged or invalid input", async () => {
    await saveFollowUp("tenant-a", lead, "", "");
    await expect(saveFollowUp("tenant-b", lead, "sms", "")).rejects.toThrow();
    await expect(saveFollowUp("tenant-a", lead, "other", "")).rejects.toThrow();
    await expect(saveFollowUp("tenant-a", lead, "whatsapp", "2027-02-30T12:30")).rejects.toThrow();
    expect(db.from).not.toHaveBeenCalled();
  });

  it.each(["42501", "PGRST116"])("propagates denied or stale updates (%s)", async code => {
    db.single.mockResolvedValue({ data: null, error: { code } });
    await expect(saveFollowUp("tenant-a", lead, "sms", "")).rejects.toEqual({ code });
  });

  it("requires an acknowledgement for the same lead", async () => {
    db.single.mockResolvedValue({ data: { id: "other" } });
    await expect(saveFollowUp("tenant-a", lead, "sms", "")).rejects.toThrow("Unconfirmed");
  });
});
