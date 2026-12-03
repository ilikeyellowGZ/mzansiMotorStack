export type ImportType = "vehicles" | "customers" | "leads";

export const importFields: Record<ImportType, { key: string; label: string; required?: boolean }[]> = {
  vehicles: [
    { key: "stock_number", label: "Stock number", required: true },
    { key: "make", label: "Make", required: true },
    { key: "model", label: "Model", required: true },
    { key: "model_year", label: "Model year", required: true },
    { key: "listing_price", label: "Listing price (ZAR)", required: true },
    { key: "vin", label: "VIN" },
    { key: "registration_number", label: "Registration number" },
    { key: "odometer_km", label: "Odometer (km)" },
  ],
  customers: [
    { key: "first_name", label: "First name" },
    { key: "last_name", label: "Last name" },
    { key: "business_name", label: "Business name" },
    { key: "email", label: "Email" },
    { key: "phone", label: "Phone" },
  ],
  leads: [
    { key: "first_name", label: "First name" },
    { key: "last_name", label: "Last name" },
    { key: "business_name", label: "Business name" },
    { key: "email", label: "Email" },
    { key: "phone", label: "Phone" },
    { key: "subject", label: "Lead subject", required: true },
    { key: "enquiry_message", label: "Enquiry message" },
    { key: "source", label: "Source" },
  ],
};

export interface ParsedCsv {
  headers: string[];
  rows: string[][];
}

export interface ImportRowResult {
  row_number: number;
  status: "valid" | "invalid" | "duplicate" | "imported";
  reason: string | null;
}

export interface ImportResult {
  job_id: string | null;
  total: number;
  valid: number;
  invalid: number;
  duplicate: number;
  imported: number;
  rows: ImportRowResult[];
}

export const MAX_CSV_BYTES = 1_048_576;
export const MAX_CSV_ROWS = 500;

export function parseCsv(input: string): ParsedCsv {
  const source = input.replace(/^\uFEFF/, "");
  const records: string[][] = [];
  let record: string[] = [];
  let cell = "";
  let quoted = false;
  let closedQuote = false;
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') { cell += '"'; i += 1; }
      else if (char === '"') { quoted = false; closedQuote = true; }
      else cell += char;
    } else if (char === '"') {
      if (cell !== "" || closedQuote) throw new Error("Malformed CSV: unexpected quote.");
      quoted = true;
    } else if (char === "," || char === "\n" || char === "\r") {
      record.push(cell);
      cell = "";
      closedQuote = false;
      if (char !== ",") {
        if (record.some(value => value.trim() !== "")) records.push(record);
        record = [];
        if (char === "\r" && source[i + 1] === "\n") i += 1;
      }
    } else {
      if (closedQuote && char !== " " && char !== "\t") throw new Error("Malformed CSV: text after closing quote.");
      if (!closedQuote) cell += char;
    }
  }
  if (quoted) throw new Error("Malformed CSV: an opening quote is not closed.");
  record.push(cell);
  if (record.some(value => value.trim() !== "")) records.push(record);
  const [rawHeaders, ...rows] = records;
  if (!rawHeaders || rows.length === 0) throw new Error("CSV needs a header row and at least one record.");
  const headers = rawHeaders.map(value => value.trim());
  if (headers.some(value => !value)) throw new Error("CSV headers cannot be blank.");
  if (new Set(headers.map(value => value.toLowerCase())).size !== headers.length) throw new Error("CSV headers must be unique.");
  if (rows.length > MAX_CSV_ROWS) throw new Error(`CSV supports up to ${MAX_CSV_ROWS} records per import.`);
  if (rows.some(row => row.length !== headers.length)) throw new Error("A CSV row has a different number of columns than the header.");
  return { headers, rows };
}

function parseNonNegativeInteger(value: string, label: string): number {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) throw new Error(`${label} must be a non-negative whole number.`);
  const number = Number(trimmed);
  if (!Number.isSafeInteger(number) || number > 2_147_483_647) throw new Error(`${label} is too large.`);
  return number;
}

export function parseRandMinor(value: string): number {
  const normalized = value.trim().replace(/^R\s*/i, "").replace(/\s/g, "");
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) throw new Error("Listing price must be a ZAR amount such as 239900.00.");
  const [whole, fraction = ""] = normalized.split(".");
  const minor = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(minor) || minor > 2_147_483_647) throw new Error("Listing price is too large.");
  return minor;
}

export function mapCsvRows(parsed: ParsedCsv, type: ImportType, mapping: Record<string, string>): Record<string, string | number>[] {
  const fields = importFields[type];
  const required = fields.filter(field => field.required);
  if (required.some(field => !mapping[field.key])) throw new Error("Map every required field before previewing.");
  const selected = Object.values(mapping).filter(Boolean);
  if (new Set(selected).size !== selected.length) throw new Error("Each CSV column can map to only one field.");
  return parsed.rows.map(source => {
    const row: Record<string, string | number> = {};
    for (const field of fields) {
      const header = mapping[field.key];
      if (!header) continue;
      const position = parsed.headers.indexOf(header);
      if (position < 0) throw new Error(`Mapped column ${header} is missing.`);
      row[field.key] = source[position].trim();
    }
    if (type === "vehicles") {
      const price = String(row.listing_price ?? "");
      const odometer = String(row.odometer_km ?? "");
      const year = String(row.model_year ?? "");
      try { row.listing_price_minor = parseRandMinor(price); }
      catch { row.listing_price_minor = price; }
      try { row.odometer_km = odometer ? parseNonNegativeInteger(odometer, "Odometer") : 0; }
      catch { row.odometer_km = odometer; }
      try { row.model_year = parseNonNegativeInteger(year, "Model year"); }
      catch { row.model_year = year; }
      delete row.listing_price;
    }
    return row;
  });
}

export function defaultMapping(headers: string[], type: ImportType): Record<string, string> {
  const mapping: Record<string, string> = {};
  for (const field of importFields[type]) {
    mapping[field.key] = headers.find(header => header.toLowerCase().replace(/[\s-]+/g, "_") === field.key) ?? "";
  }
  return mapping;
}

export function templateCsv(type: ImportType): string {
  const examples: Record<ImportType, string[]> = {
    vehicles: ["STK-001", "Toyota", "Corolla Cross", "2022", "319900.00", "", "", "42000"],
    customers: ["Nomsa", "Dlamini", "", "nomsa@example.com", "+27821234567"],
    leads: ["Nomsa", "Dlamini", "", "nomsa@example.com", "+27821234567", "Corolla Cross enquiry", "Asked about availability", "website"],
  };
  const headers = importFields[type].map(field => field.key);
  return `${headers.join(",")}\r\n${examples[type].join(",")}\r\n`;
}
