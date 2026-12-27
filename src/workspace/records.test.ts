import { beforeEach, describe, expect, it, vi } from "vitest";
import { assign, createRecord, loadPage, markAvailable, toggleTask } from "./records";

const db = vi.hoisted(() => ({
  rpc: vi.fn(), from: vi.fn(), update: vi.fn(), eq: vi.fn(), is: vi.fn(), select: vi.fn(), single: vi.fn(),
}));
vi.mock("../lib/config", () => ({ getProductionClient: () => db }));

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
};
const task = {
  id: "task", title: "Call", description: "", due_at: null, completed_at: null,
  lead_subject: null, status: "open", assigned_to_user_id: null,
};

describe("workspace Data API requests", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    for (const method of [db.from, db.update, db.eq, db.is, db.select]) method.mockReturnValue(db);
    db.single.mockResolvedValue({ data: { id: "row" } });
    db.rpc.mockResolvedValue({ data: "row" });
  });

  it("scopes filters and rejects a response for a different view", async () => {
    db.rpc.mockResolvedValue({ data: { rows: [task], manager: true, hasMore: false, members: [] } });
    await expect(loadPage("org", "leads", " search ", "new", 30)).rejects.toThrow("Invalid");
    expect(db.rpc).toHaveBeenCalledWith("workspace_page", {
      p_org: "org", p_module: "leads", p_search: "search", p_status: "new", p_offset: 30,
    });
  });

  it("converts ZAR exactly and omits client-provided ownership fields", async () => {
    await createRecord("org", "stock", form({
      stock: " A1 ", make: "Test", model: "Car", year: "2026", km: "5", price: "100.05", created_by_user_id: "other",
    }));
    expect(db.rpc).toHaveBeenCalledWith("add_stock_vehicle", {
      p_org: "org", p_stock: "A1", p_make: "Test", p_model: "Car", p_year: 2026, p_price_minor: 10005, p_odometer: 5,
    });
  });

  it("requires contact details and never infers permission to contact", async () => {
    await expect(createRecord("org", "leads", form({}))).rejects.toThrow("email or phone");
    expect(db.rpc).not.toHaveBeenCalled();
    await createRecord("org", "leads", form({ name: "Test", email: "test@example.test", subject: "Car" }), "car");
    expect(db.rpc).toHaveBeenCalledWith("capture_workspace_lead",
      expect.objectContaining({ p_vehicle: "car", p_consent: false, p_org: "org" }));
  });

  it("sends South African wall time as an instant with a lead link", async () => {
    await createRecord("org", "tasks", form({ title: "Follow up", due: "2027-02-01T08:00" }), "lead");
    expect(db.rpc).toHaveBeenCalledWith("add_workspace_task", {
      p_org: "org", p_title: "Follow up", p_due: "2027-02-01T06:00:00.000Z", p_assignee: null, p_lead: "lead",
    });
  });

  it("updates only the visible task and checks the previous status", async () => {
    await toggleTask("org", task);
    expect(db.from).toHaveBeenCalledWith("dealership_tasks");
    expect(db.eq.mock.calls).toEqual([["organization_id", "org"], ["id", task.id], ["status", "open"]]);
    expect(db.update).toHaveBeenCalledWith({ status: "completed" });
    await toggleTask("org", { ...task, status: "completed" });
    expect(db.update).toHaveBeenLastCalledWith({ status: "open" });
  });

  it("guards assignment changes against stale data and reports denied writes", async () => {
    db.single.mockResolvedValue({ error: { code: "42501" } });
    await expect(assign("org", task, "member")).rejects.toMatchObject({ code: "42501" });
    expect(db.is).toHaveBeenCalledWith("assigned_to_user_id", null);
    expect(db.eq).toHaveBeenCalledWith("organization_id", "org");
    expect(db.eq).toHaveBeenCalledWith("id", task.id);
    expect(db.update).toHaveBeenCalledWith({ assigned_to_user_id: "member" });
  });

  it("does not claim success if a draft was removed or already changed", async () => {
    db.single.mockResolvedValue({ data: null });
    await expect(markAvailable("org", {
      id: "car", stock_number: "A1", make: "Test", model: "Car", variant: null, status: "draft",
      odometer_km: 10, model_year: 2025, listing_price_minor: 100,
    })).rejects.toThrow("Unconfirmed");
    expect(db.eq.mock.calls).toEqual([["organization_id", "org"], ["id", "car"], ["status", "draft"]]);
  });
});
