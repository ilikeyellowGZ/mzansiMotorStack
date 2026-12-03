import { describe, expect, it } from "vitest";
import { defaultMapping, mapCsvRows, parseCsv, parseRandMinor, templateCsv } from "./csvImport";

describe("CSV imports", () => {
  it("parses BOM, quoted commas, escaped quotes and embedded newlines", () => {
    const parsed = parseCsv('\uFEFFname,notes\r\n"Polo, GTI","Asked ""again""\nthen left"\r\n');
    expect(parsed.headers).toEqual(["name", "notes"]);
    expect(parsed.rows).toEqual([["Polo, GTI", 'Asked "again"\nthen left']]);
  });

  it("rejects malformed and ambiguous CSV columns", () => {
    expect(() => parseCsv('a,b\n"unclosed,value')).toThrow(/not closed/);
    expect(() => parseCsv('email,Email\na,b')).toThrow(/unique/);
    expect(() => parseCsv('a,b\n1')).toThrow(/different number/);
  });

  it("maps vehicle prices to cents and leaves invalid rows for server validation", () => {
    const parsed = parseCsv('stock_number,make,model,model_year,listing_price,odometer_km\nSTK-1,Toyota,Corolla,2022,239900.50,42000\nSTK-2,Ford,Fiesta,not-year,bad-price,-2');
    const rows = mapCsvRows(parsed, "vehicles", defaultMapping(parsed.headers, "vehicles"));
    expect(rows[0]).toMatchObject({ listing_price_minor: 23990050, model_year: 2022, odometer_km: 42000 });
    expect(rows[1]).toMatchObject({ listing_price_minor: "bad-price", model_year: "not-year", odometer_km: "-2" });
  });

  it("provides matching templates for every supported record type", () => {
    for (const type of ["vehicles", "customers", "leads"] as const) {
      const parsed = parseCsv(templateCsv(type));
      expect(mapCsvRows(parsed, type, defaultMapping(parsed.headers, type))).toHaveLength(1);
    }
    expect(parseRandMinor("R 239900.50")).toBe(23990050);
    expect(() => parseRandMinor("-1")).toThrow();
  });
});
