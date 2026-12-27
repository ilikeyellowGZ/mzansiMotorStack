import { describe, expect, it } from "vitest";
import { safeInternalPath, startDestination } from "./redirect";

describe("safeInternalPath", () => {
  it("preserves safe in-app paths and their query strings", () => {
    expect(safeInternalPath("/app/leads?filter=open#latest", "https://mzansi.test"))
      .toBe("/app/leads?filter=open#latest");
  });

  it.each([
    "https://attacker.test/collect",
    "//attacker.test/collect",
    "/nested/..//attacker.test/collect",
    "/%2e%2e//attacker.test/collect",
    "/\\attacker.test/collect",
    "",
    null,
    undefined,
  ])("falls back for unsafe redirect %s", (value) => {
    expect(safeInternalPath(value, "https://mzansi.test")).toBe("/onboarding");
  });

  it("rejects paths that resolve to a different origin", () => {
    expect(safeInternalPath("https://mzansi.test.evil.test/path", "https://mzansi.test"))
      .toBe("/onboarding");
  });
});

describe("start links", () => {
  it("keeps ordinary signup and its return path", () => {
    expect(startDestination("")).toBe("/signup");
    expect(startDestination("?redirect_url=%2Fapp")).toBe("/signup?redirect_url=%2Fapp");
  });

  it.each(["?reference=mms-123", "?trxref=mms-123", "?reference=&trxref=mms-123"])(
    "sends checkout returns to protected verification for %s", search => {
      expect(startDestination(search)).toBe("/onboarding?reference=mms-123");
    },
  );
});
