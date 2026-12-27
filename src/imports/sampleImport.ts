import { templateCsv, type ImportResult, type ImportType } from "./csvImport";
import { leadSources } from "../lib/leadSources";

// Fixed template rows only. These illustrate the review table, never a server decision.
export function sampleCsv(type: ImportType) {
  const [header, example] = templateCsv(type).split("\r\n");
  const invalid = type === "vehicles" ? example.replace("2022", "1800") : example.replace("nomsa@example.com", "invalid");
  return [header, example, example, invalid].join("\r\n");
}

export function reviewSamples(type: ImportType, records: Record<string, string | number>[]): ImportResult {
  const seen = new Set<string>();
  const rows: ImportResult["rows"] = records.map((record, index) => {
    const row_number = index + 1;
    const email = String(record.email || "");
    const contact = email || record.phone;
    let reason = "";
    if (type === "vehicles") {
      if (!record.stock_number || !record.make || !record.model) reason = "Stock number, make and model are required.";
      else if (typeof record.model_year !== "number" || record.model_year < 1886 || record.model_year > 2100) reason = "Model year must be between 1886 and 2100.";
      else if (typeof record.listing_price_minor !== "number") reason = "Listing price must be a non-negative ZAR amount.";
      else if (typeof record.odometer_km !== "number") reason = "Odometer must be a non-negative whole number.";
    } else if (!contact) reason = "Email or phone is required.";
    else if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) reason = "Email address is invalid.";
    else if (!record.first_name && !record.last_name && !record.business_name) reason = "A customer name or business name is required.";
    else if (type === "leads" && !record.subject) reason = "Lead subject is required.";
    else if (type === "leads" && !leadSources.includes(String(record.source ?? "").trim() || "other")) reason = "Lead source is unsupported.";
    if (reason) return { row_number, status: "invalid", reason };
    const key = type === "vehicles" ? String(record.stock_number) : [contact, record.subject].join(":");
    if (seen.has(key)) return { row_number, status: "duplicate", reason: "Another row in this sample has the same details." };
    seen.add(key);
    return { row_number, status: "valid", reason: null };
  });
  const count = (status: string) => rows.filter(row => row.status === status).length;
  return { job_id: null, total: rows.length, valid: count("valid"), duplicate: count("duplicate"), invalid: count("invalid"), imported: 0, rows };
}
