import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { leadSources } from "../lib/leadSources";
import { LeadFollowUp } from "./LeadFollowUp";
import { WhatsAppSetup } from "./WhatsAppSetup";
import { assign, createRecord, explain, loadPage, markAvailable, statuses, toggleTask,
  type Item, type Member, type Page, type View } from "./records";
import "./records.css";

const labels = { stock: "vehicle", leads: "lead", tasks: "task" };
const price = new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" });
const date = new Intl.DateTimeFormat("en-ZA", { timeZone: "Africa/Johannesburg", dateStyle: "medium", timeStyle: "short" });
const label = (s: string) => s === "whatsapp" ? "WhatsApp" : s.charAt(0).toUpperCase() + s.slice(1).replaceAll("_", " ");
type Editor = { view: View; parent?: string; context?: string } | { view: "followUp"; id: string };

function Members({ members }: { members: Member[] }) {
  return <><option value="">Unassigned</option>
    {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</>;
}

function Fields({ view, members }: { view: View; members: Member[] }) {
  if (view === "stock") return <>
    <label className="field">Stock number<input name="stock" required /></label>
    <label className="field">Make<input name="make" required /></label>
    <label className="field">Model<input name="model" required /></label>
    <label className="field">Year<input name="year" type="number" min="1886" max="2100" required /></label>
    <label className="field">Listing price (ZAR)<input name="price" inputMode="decimal" required /></label>
    <label className="field">Odometer (km)<input name="km" type="number" min="0" required /></label>
    <p>Saved as a draft at the main location. This does not publish a listing.</p>
  </>;
  if (view === "leads") return <>
    <label className="field">Customer name<input name="name" required /></label>
    <label className="field">Email<input type="email" name="email" /></label>
    <label className="field">Phone<input type="tel" name="phone" /></label>
    <p>Enter an email or phone. A matching customer will be linked without changing their details.</p>
    <label className="field">Subject<input name="subject" required /></label>
    <label className="field">Source<select name="source">{leadSources.map(s => <option key={s} value={s}>{label(s)}</option>)}</select></label>
    <label className="field">Enquiry<textarea name="message" rows={2} /></label>
    <label><input name="consent" type="checkbox" /> Customer gave permission to respond to this enquiry</label>
  </>;
  return <>
    <label className="field">Task title<input name="title" required /></label>
    <label className="field">Assign to<select name="assignee"><Members members={members} /></select></label>
    <label className="field">Due (South Africa, optional)<input name="due" type="datetime-local" /></label>
  </>;
}

function Details({ row }: { row: Item }) {
  if ("stock_number" in row) return <>
    <h3>{row.model_year} {row.make} {row.model} {row.variant}</h3>
    <p>{row.stock_number} · {row.odometer_km.toLocaleString("en-ZA")} km · {price.format(row.listing_price_minor / 100)}</p>
  </>;
  if ("subject" in row) return <>
    <h3>{row.subject || "Enquiry"}</h3>
    <p>{[row.customer, row.email, row.phone, row.vehicle, label(row.source)].filter(Boolean).join(" · ")}</p>
    {row.enquiry_message && <p>{row.enquiry_message}</p>}
    {!row.consent_to_contact && <b>Permission to respond has not been recorded.</b>}
    {row.follow_up_at && <p>Follow up {date.format(new Date(row.follow_up_at))} SAST</p>}
  </>;
  return <>
    <h3>{row.title}</h3>
    {row.lead_subject && <p>Lead · {row.lead_subject}</p>}
    {row.description && <p>{row.description}</p>}
    {row.due_at && <p>Due {date.format(new Date(row.due_at))} SAST</p>}
    {row.completed_at && <p>Completed {date.format(new Date(row.completed_at))} SAST</p>}
  </>;
}

export default function WorkspaceRecords({ org, view, search }: { org: string; view: View; search: string }) {
  const [status, setStatus] = useState("");
  const [offset, setOffset] = useState(0);
  const [revision, refresh] = useState(0);
  const [page, setPage] = useState<Page | null>(null);
  const [failed, setFailed] = useState(false);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState(search);
  useEffect(() => {
    if (editor || search === query) return;
    const timer = setTimeout(() => { setQuery(search); setOffset(0); }, 250);
    return () => clearTimeout(timer);
  }, [editor, query, search]);
  useEffect(() => {
    let active = true;
    setFailed(false);
    setPage(null);
    loadPage(org, view, query, status, offset).then(
      result => { if (active) setPage(result); },
      () => { if (active) setFailed(true); },
    );
    return () => { active = false; };
  }, [org, view, query, status, offset, revision]);

  async function save(change: () => Promise<void>, message: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await change();
      setEditor(null);
      setNotice(message);
      refresh(n => n + 1);
    } catch (e) {
      setError(explain(e));
    } finally {
      setBusy(false);
    }
  }
  function begin(next: Editor | null) {
    setEditor(next);
    setError("");
    setNotice("");
  }
  const locked = busy || !!editor;
  return <section className="panel records" aria-label={"Dealership " + view}>
    <div className="record-actions">
      <label>Status <select value={status} disabled={locked} onChange={e => { setStatus(e.target.value); setOffset(0); }}>
        <option value="">All</option>{statuses[view].map(s => <option key={s} value={s}>{label(s)}</option>)}
      </select></label>
      <button className="button button-outline" disabled={locked} onClick={() => refresh(n => n + 1)}>{failed ? "Retry" : "Refresh"}</button>
      {page?.manager && !editor && <button className="button button-primary" disabled={busy}
        onClick={() => begin({ view })}>Add {labels[view]}</button>}
    </div>
    {error && editor?.view !== "followUp" && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {failed ? <p role="alert">Unable to load these records. Check your access or retry.</p>
      : !page ? <p role="status">Loading records…</p> : <>
        {!page.manager && <p>View only. {view !== "stock" && "Only records assigned to you are shown."}</p>}
        {view === "leads" && page.manager && <WhatsAppSetup key={org} org={org} />}
        {page.manager && editor && editor.view !== "followUp" && <form onSubmit={e => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          void save(() => createRecord(org, editor.view, data, editor.parent),
            label(labels[editor.view]) + " saved" + (editor.view === view ? "." : " in " + editor.view + "."));
        }}>
          {search !== query && <p>Search will update when you finish editing.</p>}
          <h3>Add {labels[editor.view]} {editor.context && " · " + editor.context}</h3>
          <fieldset disabled={busy}><Fields view={editor.view} members={page.members} /></fieldset>
          <div className="record-actions">
            <button className="button button-primary" disabled={busy}>{busy ? "Saving…" : "Save " + labels[editor.view]}</button>
            <button className="button button-outline" type="button" disabled={busy} onClick={() => begin(null)}>Cancel</button>
          </div>
        </form>}
        {!page.rows.length && <p>No matching records. {page.manager && view !== "tasks" && <Link to="/app/imports">Import CSV</Link>}</p>}
        {page.rows.map(row => <article key={row.id}>
          <div><small>{label(row.status)}</small><Details row={row} /></div>
          {page.manager && <div className="record-actions">
            {"stock_number" in row ? <>
              {row.status === "draft" && <button className="button button-outline" disabled={locked}
                onClick={() => void save(() => markAvailable(org, row), "Vehicle marked available.")}>Mark available</button>}
              <button className="button button-outline" disabled={locked}
                onClick={() => begin({ view: "leads", parent: row.id, context: row.stock_number })}>Add lead</button>
            </> : <>
              <label>Assigned to <select disabled={locked} value={row.assigned_to_user_id ?? ""}
                onChange={e => {
                  const member = e.target.value;
                  void save(() => assign(org, row, member), "Assignment saved.");
                }}>
                {row.assigned_to_user_id && !page.members.some(m => m.id === row.assigned_to_user_id) &&
                  <option disabled value={row.assigned_to_user_id}>Inactive member</option>}
                <Members members={page.members} />
              </select></label>
              {"subject" in row ? <>
                <button className="button button-outline" disabled={locked}
                  onClick={() => begin({ view: "followUp", id: row.id })}>Follow-up</button>
                <button className="button button-outline" disabled={locked}
                  onClick={() => begin({ view: "tasks", parent: row.id, context: row.subject ?? "Enquiry" })}>Add task</button>
              </>
              : row.status !== "cancelled" && <button className="button button-outline" disabled={locked}
                onClick={() => void save(() => toggleTask(org, row), "Task updated.")}>{row.status === "completed" ? "Reopen" : "Complete"}</button>}
            </>}
          </div>}
          {page.manager && editor?.view === "followUp" && editor.id === row.id &&
            <LeadFollowUp org={org} id={row.id} busy={busy} error={error} save={save} cancel={() => begin(null)} />}
        </article>)}
        {(offset > 0 || page.hasMore) && <div className="record-actions">
          <button className="button button-outline" disabled={locked || !offset} onClick={() => setOffset(offset - 30)}>Previous</button>
          <span>Page {offset / 30 + 1}</span>
          <button className="button button-outline" disabled={locked || !page.hasMore} onClick={() => setOffset(offset + 30)}>Next</button>
        </div>}
      </>}
  </section>;
}
