import { describe, expect, it } from "vitest";
import { isDemoWorkspace } from "./routes";

describe("workspace isolation", () => {
  it("keeps public demo routes outside authentication even in production", () => {
    for (const path of ["/demo", "/demo/stock/", "/DEMO/Leads", "/demo/team", "/demo/imports", "/demo/status", "/demo/unknown"]) {
      expect(isDemoWorkspace(path, "production")).toBe(true);
    }
  });

  it("reserves real app routes for the protected workspace outside demo mode", () => {
    for (const path of ["/app", "/app/team", "/app/imports", "/app/tasks"]) {
      expect(isDemoWorkspace(path, "production")).toBe(false);
      expect(isDemoWorkspace(path, "unconfigured")).toBe(false);
      expect(isDemoWorkspace(path, "demo")).toBe(true);
    }
    for (const path of ["/demonstration", "/account", "/onboarding", "/login", "/application"]) {
      expect(isDemoWorkspace(path, "demo")).toBe(false);
    }
  });
});
