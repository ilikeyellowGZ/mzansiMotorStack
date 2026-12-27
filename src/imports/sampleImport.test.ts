import { describe, expect, it } from "vitest";
import { defaultMapping, mapCsvRows, parseCsv } from "./csvImport";
import { reviewSamples, sampleCsv } from "./sampleImport";

describe("local import review", () => {
  it("accepts WhatsApp as a lead source and keeps SMS as a contact channel only", () => {
    const lead = { first_name: "Example", email: "buyer@example.test", subject: "Visit" };
    expect(reviewSamples("leads", [{ ...lead, source: "whatsapp" }]).valid).toBe(1);
    expect(reviewSamples("leads", [{ ...lead, source: "sms" }]).invalid).toBe(1);
    expect(reviewSamples("leads", [{ ...lead, source: "" }]).valid).toBe(1);
  });

  for (const type of ["vehicles", "customers", "leads"] as const) {
    it(`reviews the ${type} sample with the real CSV mapper without importing`, () => {
      const file = parseCsv(sampleCsv(type));
      const rows = mapCsvRows(file, type, defaultMapping(file.headers, type));
      const preview = reviewSamples(type, rows);
      expect(preview).toMatchObject({ total: 3, valid: 1, duplicate: 1, invalid: 1, imported: 0, job_id: null });
      expect(preview.rows.map(row => row.status)).toEqual(["valid", "duplicate", "invalid"]);
    });
  }

  it("uses the selected columns when validating sample contacts", () => {
    const file = parseCsv(sampleCsv("customers"));
    const rows = mapCsvRows(file, "customers", { first_name: "first_name", email: "last_name" });
    expect(reviewSamples("customers", rows).invalid).toBe(3);
  });
});
