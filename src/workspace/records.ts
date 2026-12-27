import { getProductionClient } from "../lib/config";
import type { Database } from "../lib/database.types";
import { parseRandMinor } from "../imports/csvImport";

export const statuses = {
  stock: ["draft", "available", "reserved", "sold", "archived"],
  leads: ["new", "contacted", "qualified", "test_drive", "negotiation", "won", "lost", "nurture"],
  tasks: ["open", "in_progress", "completed", "cancelled"],
};
export type View = keyof typeof statuses;
type Tables = Database["public"]["Tables"];
type Vehicle = Pick<Tables["vehicles"]["Row"], "id" | "make" | "model" | "variant" | "model_year" |
  "stock_number" | "status" | "odometer_km" | "listing_price_minor">;
type Lead = Pick<Tables["leads"]["Row"], "id" | "subject" | "enquiry_message" | "source" | "status" |
  "consent_to_contact" | "assigned_to_user_id" | "follow_up_at"> &
  { customer: string | null; email: string | null; phone: string | null; vehicle: string | null };
type Task = Pick<Tables["dealership_tasks"]["Row"], "id" | "title" | "description" | "status" |
  "assigned_to_user_id" | "due_at" | "completed_at"> & { lead_subject: string | null };
export type Item = Vehicle | Lead | Task;
export type Member = { id: string; name: string };
export type Page = { manager: boolean; members: Member[]; rows: Item[]; hasMore: boolean };

export async function loadPage(org: string, view: View, search: string, status: string, offset: number) {
  const { data, error } = await getProductionClient().rpc("workspace_page", {
    p_org: org, p_module: view, p_search: search.trim(), p_status: status, p_offset: offset,
  });
  if (error) throw error;
  const page = data as Page | null;
  const field = { stock: "stock_number", leads: "subject", tasks: "title" }[view];
  if (!page || typeof page.manager !== "boolean" || typeof page.hasMore !== "boolean" ||
      !Array.isArray(page.members) || !Array.isArray(page.rows) ||
      !page.rows.every(row => row && typeof row.id === "string" && field in row)) {
    throw new Error("Invalid workspace response");
  }
  return page;
}

function confirmed({ data, error }: { data: unknown; error: unknown }) {
  if (error) throw error;
  if (!data) throw new Error("Unconfirmed change");
}

export async function createRecord(org: string, view: View, form: FormData, parent?: string) {
  const db = getProductionClient();
  const field = (name: string) => String(form.get(name) ?? "").trim();
  if (view === "stock") {
    return confirmed(await db.rpc("add_stock_vehicle", {
      p_org: org, p_stock: field("stock"), p_make: field("make"), p_model: field("model"),
      p_year: Number(field("year")), p_price_minor: parseRandMinor(field("price")), p_odometer: Number(field("km")),
    }));
  }
  if (view === "leads") {
    if (!field("email") && !field("phone")) throw new Error("Enter an email or phone number.");
    return confirmed(await db.rpc("capture_workspace_lead", {
      p_org: org, p_name: field("name"), p_phone: field("phone"), p_email: field("email"),
      p_subject: field("subject"), p_message: field("message"), p_source: field("source"),
      p_consent: form.has("consent"), p_vehicle: parent,
    }));
  }
  const due = field("due");
  return confirmed(await db.rpc("add_workspace_task", {
    p_org: org, p_title: field("title"), p_assignee: field("assignee") || null, p_lead: parent,
    p_due: due ? new Date(due + "+02:00").toISOString() : undefined,
  }));
}

export async function assign(org: string, row: Lead | Task, member: string) {
  const table = "subject" in row ? "leads" : "dealership_tasks";
  const query = getProductionClient().from(table).update({ assigned_to_user_id: member || null })
    .eq("organization_id", org).eq("id", row.id);
  // Require the assignment still shown on screen. A concurrent edit must be reviewed.
  if (row.assigned_to_user_id) query.eq("assigned_to_user_id", row.assigned_to_user_id);
  else query.is("assigned_to_user_id", null);
  confirmed(await query.select("id").single());
}

export async function markAvailable(org: string, row: Vehicle) {
  confirmed(await getProductionClient().from("vehicles").update({ status: "available" })
    .eq("organization_id", org).eq("id", row.id).eq("status", "draft").select("id").single());
}

export async function toggleTask(org: string, row: Task) {
  // The database stamps completion time.
  confirmed(await getProductionClient().from("dealership_tasks")
    .update({ status: row.status === "completed" ? "open" : "completed" })
    .eq("organization_id", org).eq("id", row.id).eq("status", row.status).select("id").single());
}

export function explain(error: unknown) {
  if (error && typeof error === "object" && "code" in error) {
    if (error.code === "42501") return "Access denied. Check your dealership membership.";
    if (error.code === "23505") return "This stock number already exists.";
    if (error.code === "PGRST116") return "This record changed or is unavailable. Refresh and review it.";
    if (error.code === "23514" || error.code === "23503") return "Check your entries and the selected dealership records.";
    if (error.code === "P0001" && "message" in error && typeof error.message === "string" &&
        error.message.startsWith("Contact matches multiple")) return "These contact details match multiple customers. Review them before saving.";
  }
  if (error instanceof Error && /^(Listing price |Enter an email or phone number\.)/.test(error.message)) return error.message;
  return "Save unconfirmed. Refresh and check the records before retrying.";
}
