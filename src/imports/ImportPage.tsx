import { useEffect, useState } from "react";
import { ArrowForward, Download, TableView, VerifiedUser, Upload } from "../brand/CrmIcons";
import {
  MAX_CSV_BYTES, defaultMapping, importFields, mapCsvRows, parseCsv,
  templateCsv, type ImportResult, type ImportType, type ParsedCsv,
} from "./csvImport";
import {
  loadImportContext, loadImportHistory, processImport,
  type ImportContext, type ImportHistoryItem,
} from "./importRepository";
import { reviewSamples, sampleCsv } from "./sampleImport";
import "./imports.css";

const typeLabels: Record<ImportType, string> = {
  vehicles: "Vehicles", customers: "Customers", leads: "Leads",
};
const importDateFormatter = new Intl.DateTimeFormat("en-ZA", { dateStyle: "medium" });

function downloadTemplate(type: ImportType) {
  const blob = new Blob([templateCsv(type)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `motorstack-${type}-template.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function rowLabel(row: Record<string, string | number>, type: ImportType) {
  if (type === "vehicles") return [row.stock_number, row.make, row.model].filter(Boolean).join(" · ") || "Vehicle";
  if (type === "leads") return String(row.subject || "Lead");
  return [row.business_name || [row.first_name, row.last_name].filter(Boolean).join(" "), row.email || row.phone].filter(Boolean).join(" · ") || "Customer";
}

function ImportHistory({ history }: { history: ImportHistoryItem[] }) {
  return <section className="panel import-history" aria-labelledby="import-history-title">
    <div className="panel-header"><div><span className="panel-kicker">THIS DEALERSHIP</span><h2 id="import-history-title">Recent imports</h2></div></div>
    {history.length ? <div className="import-review-list"><table><thead><tr><th>File</th><th>Type</th><th>Date</th><th>Imported</th><th>Skipped</th></tr></thead><tbody>{history.map(job => <tr key={job.id}><td><TableView size={18} /> {job.file_name}</td><td>{typeLabels[job.import_type as ImportType] || job.import_type}</td><td>{importDateFormatter.format(new Date(job.created_at))}</td><td>{job.valid_rows}</td><td>{job.invalid_rows + job.duplicate_rows}</td></tr>)}</tbody></table></div> : <p>No imports yet. Use a template to prepare your first file.</p>}
  </section>;
}

function ImportReview({ result, completed, mappedRows, type, organizationName, busy, onCommit, onRestart }: {
  result: ImportResult;
  completed: boolean;
  mappedRows: Record<string, string | number>[];
  type: ImportType;
  organizationName: string;
  busy: boolean;
  onCommit?: () => void;
  onRestart: () => void;
}) {
  return <section className="panel import-review" aria-labelledby="import-review-title">
    <div className="panel-header"><div><span className="panel-kicker">{completed ? "IMPORT COMPLETE" : "STEP 3"}</span><h2 id="import-review-title">{completed ? "Import results" : "Review before adding"}</h2></div></div>
    <div className="import-summary" aria-label="Import summary"><span><b>{result.total}</b>Total</span><span><b>{completed ? result.imported : result.valid}</b>{completed ? "Imported" : "Ready"}</span><span><b>{result.duplicate}</b>Duplicates skipped</span><span><b>{result.invalid}</b>Invalid</span></div>
    <div className="import-review-list"><table><thead><tr><th>CSV row</th><th>Record</th><th>Status</th><th>Reason</th></tr></thead><tbody>{result.rows.map(row => <tr key={row.row_number}><td>{row.row_number + 1}</td><td>{rowLabel(mappedRows[row.row_number - 1] || {}, type)}</td><td><span className={`import-status import-status-${row.status}`}>{row.status === "valid" ? "Ready" : row.status === "imported" ? "Imported" : row.status === "duplicate" ? "Skipped" : "Invalid"}</span></td><td>{row.reason || "—"}</td></tr>)}</tbody></table></div>
    {!onCommit ? <div className="import-actions"><p>Sample review only. Live imports require server validation and confirmation.</p><button className="button button-outline" onClick={onRestart}>Start another preview</button></div>
      : completed ? <div className="import-actions"><p>{result.imported} records were added to {organizationName}.</p><button type="button" className="button button-outline" onClick={onRestart}>Start another import</button></div>
      : <div className="import-actions"><p>{result.valid} valid records will be added. Duplicates and invalid rows will be skipped. The server checks again before saving.</p><button type="button" className="button button-primary" disabled={busy || result.valid === 0} onClick={onCommit}>{busy ? "Importing…" : `Import ${result.valid} records`}<ArrowForward size={18} /></button></div>}
  </section>;
}

export function ImportPage({ sample = false }: { sample?: boolean }) {
  const [type, setType] = useState<ImportType>("vehicles");
  const [context, setContext] = useState<ImportContext | null>(sample ? { organizationId: "sample", organizationName: "Mzansi Motors", canImport: true } : null);
  const [loading, setLoading] = useState(!sample);
  const [history, setHistory] = useState<ImportHistoryItem[]>([]);
  const [parsed, setParsed] = useState<ParsedCsv | null>(null);
  const [fileName, setFileName] = useState("");
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [mappedRows, setMappedRows] = useState<Record<string, string | number>[]>([]);
  const [preview, setPreview] = useState<ImportResult | null>(null);
  const [completed, setCompleted] = useState<ImportResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (sample) return;
    let active = true;
    void (async () => {
      try {
        const nextContext = await loadImportContext();
        if (!active) return;
        setContext(nextContext);
        if (nextContext?.canImport) {
          const nextHistory = await loadImportHistory(nextContext.organizationId);
          if (active) setHistory(nextHistory);
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load import access.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [sample]);

  function changeType(next: ImportType) {
    if (busy) return;
    setType(next);
    setParsed(null);
    setFileName("");
    setMapping({});
    setMappedRows([]);
    setPreview(null);
    setCompleted(null);
    setError("");
  }

  async function chooseFile(file: File | undefined) {
    if (busy) return;
    setParsed(null);
    setFileName("");
    setMapping({});
    setMappedRows([]);
    setPreview(null);
    setCompleted(null);
    setError("");
    if (!file) return;
    setBusy(true);
    try {
      if (!file.name.toLowerCase().endsWith(".csv")) throw new Error("Choose a .csv file.");
      if (file.size > MAX_CSV_BYTES) throw new Error("CSV files must be under 1 MB.");
      const text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
      const next = parseCsv(text);
      setParsed(next);
      setFileName(file.name);
      setMapping(defaultMapping(next.headers, type));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not read this CSV file.");
    } finally {
      setBusy(false);
    }
  }

  async function showPreview() {
    if (!context || !parsed) return;
    setError("");
    setPreview(null);
    setCompleted(null);
    setBusy(true);
    try {
      const rows = mapCsvRows(parsed, type, mapping);
      const result = sample ? reviewSamples(type, rows) : await processImport(context, type, fileName, rows, false);
      setMappedRows(rows);
      setPreview(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not preview the import.");
    } finally {
      setBusy(false);
    }
  }

  async function commitImport() {
    if (sample || !context || !preview || !mappedRows.length) return;
    setError("");
    setBusy(true);
    try {
      const result = await processImport(context, type, fileName, mappedRows, true);
      setCompleted(result);
      setPreview(null);
      try { setHistory(await loadImportHistory(context.organizationId)); }
      catch { setError("Import completed, but recent imports could not refresh. Reload this page to see the history."); }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not complete the import.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <section className="panel import-state" role="status">Checking import access…</section>;
  if (!context) return <section className="panel import-state"><h2>Import unavailable</h2><p>{error || "Create or join a dealership before importing records."}</p></section>;
  if (context.activationPending) return <section className="panel import-state"><h2>Workspace inactive</h2><p>Imports are available when this dealership is active.</p></section>;
  if (!context.canImport) return <section className="panel import-state"><h2>Manager access required</h2><p>Ask a dealership owner or manager to import records for {context.organizationName}.</p></section>;

  const fields = importFields[type];
  const result = completed ?? preview;
  return <div className="import-page">
    <section className="panel import-intro">
      <span className="panel-kicker">BRING YOUR RECORDS TOGETHER</span>
      <h2>Import dealership data</h2>
      {sample ? <p>Choose a sample CSV, map its columns and review which records are ready to import.</p> : <p>Start with one CSV for vehicles, customers or leads. Map its columns, review the results, then choose when to add valid records to {context.organizationName}.</p>}
      <div className="import-privacy"><VerifiedUser size={18} /><span>{sample ? "Only fictional examples are available. This preview runs locally and cannot save or send records." : "The CSV file stays in this browser. Mapped rows are sent for validation; previews are not saved. Approved records, the file name and import totals are saved."}</span></div>
    </section>

    <section className="panel import-setup" aria-labelledby="import-setup-title">
      <div className="panel-header"><div><span className="panel-kicker">STEP 1</span><h2 id="import-setup-title">Choose your records</h2></div></div>
      <div className="import-type-grid" role="group" aria-label="Record type">
        {(["vehicles", "customers", "leads"] as ImportType[]).map(option => <button key={option} type="button" disabled={busy} className={`import-type ${type === option ? "selected" : ""}`} aria-pressed={type === option} onClick={() => changeType(option)}><b>{typeLabels[option]}</b><small>{option === "vehicles" ? "Stock and listing prices" : option === "customers" ? "Contacts and businesses" : "Enquiries with contacts"}</small></button>)}
      </div>
      <div className="import-file-row">
        {sample ? <button className="import-file-input" type="button" onClick={() => {
          const csv = parseCsv(sampleCsv(type));
          changeType(type);
          setParsed(csv);
          setMapping(defaultMapping(csv.headers, type));
          setFileName(`sample-${type}.csv`);
        }}><TableView size={18} />{fileName || "Use sample CSV"}</button> : <label className="import-file-input"><Upload size={18} /><span>{fileName || "Choose a CSV file"}</span><input type="file" disabled={busy} accept=".csv,text/csv" onChange={event => { void chooseFile(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} /></label>}
        <button type="button" className="button button-outline" onClick={() => downloadTemplate(type)}><Download size={18} /> Download template</button>
      </div>
      <p className="import-help">UTF-8 CSV · Up to 500 records and 1 MB per import · Existing records are skipped</p>
    </section>

    {parsed && <section className="panel import-mapping" aria-labelledby="import-mapping-title">
      <div className="panel-header"><div><span className="panel-kicker">STEP 2</span><h2 id="import-mapping-title">Map CSV columns</h2></div><span className="import-count">{parsed.rows.length} records</span></div>
      <p>Choose the CSV column for each field. Required fields are marked with an asterisk. Each column can be used once.</p>
      <div className="import-mapping-grid">
        {fields.map(field => <label key={field.key} className="import-mapping-field"><span>{field.label}{field.required ? " *" : ""}</span><select disabled={busy} value={mapping[field.key] ?? ""} onChange={event => { setMapping(current => ({ ...current, [field.key]: event.target.value })); setPreview(null); setCompleted(null); }}><option value="">{field.required ? "Choose a column" : "Do not import"}</option>{parsed.headers.map(header => <option key={header} value={header}>{header}</option>)}</select></label>)}
      </div>
      <div className="import-actions"><button type="button" className="button button-dark" disabled={busy} onClick={() => { void showPreview(); }}>{busy ? "Checking records…" : "Preview import"}<ArrowForward size={18} /></button></div>
    </section>}

    {error && <div className="import-error" role="alert">{error}</div>}

    {result && <ImportReview result={result} completed={Boolean(completed)} mappedRows={mappedRows} type={type} organizationName={context.organizationName} busy={busy} onCommit={sample ? undefined : () => { void commitImport(); }} onRestart={() => changeType(type)} />}

    <ImportHistory history={history} />
  </div>;
}
