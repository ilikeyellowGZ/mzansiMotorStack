import { getProductionClient } from "../lib/config";
import type { Json } from "../lib/database.types";
import type { ImportResult, ImportType } from "./csvImport";

export interface ImportContext {
  organizationId: string;
  organizationName: string;
  canImport: boolean;
  activationPending?: boolean;
}

export interface ImportHistoryItem {
  id: string;
  file_name: string;
  import_type: string;
  created_at: string;
  total_rows: number;
  valid_rows: number;
  invalid_rows: number;
  duplicate_rows: number;
  status: string;
}

export async function loadImportContext(): Promise<ImportContext | null> {
  const client = getProductionClient();
  const { data: organization, error: organizationError } = await client
    .from("organizations")
    .select("id, name, onboarding_status")
    .order("created_at", { ascending: true })
    .order("id")
    .limit(1)
    .maybeSingle();
  if (organizationError) throw organizationError;
  if (!organization) return null;
  const { data: profile, error: profileError } = await client.from("profiles").select("id").maybeSingle();
  if (profileError) throw profileError;
  if (!profile) return null;
  const { data: membership, error: membershipError } = await client
    .from("organization_memberships")
    .select("role, status")
    .eq("organization_id", organization.id)
    .eq("user_id", profile.id)
    .maybeSingle();
  if (membershipError) throw membershipError;
  return {
    organizationId: organization.id,
    organizationName: organization.name,
    activationPending: organization.onboarding_status !== "active",
    canImport: organization.onboarding_status === "active" && membership?.status === "active" && (membership.role === "owner" || membership.role === "manager"),
  };
}

export async function processImport(
  context: ImportContext,
  type: ImportType,
  fileName: string,
  rows: Record<string, string | number>[],
  commit: boolean,
): Promise<ImportResult> {
  if (!context.canImport) throw new Error("Only a dealership owner or manager can import records.");
  const client = getProductionClient();
  const { data, error } = await client.rpc("process_csv_import", {
    p_organization_id: context.organizationId,
    p_import_type: type,
    p_file_name: fileName,
    p_rows: rows as Json,
    p_commit: commit,
  });
  if (error) throw error;
  if (!data || typeof data !== "object" || Array.isArray(data) || !("rows" in data) || !Array.isArray(data.rows)) {
    throw new Error("The import service returned an unexpected response.");
  }
  return data as unknown as ImportResult;
}

export async function loadImportHistory(organizationId: string): Promise<ImportHistoryItem[]> {
  const client = getProductionClient();
  const { data, error } = await client
    .from("import_jobs")
    .select("id,file_name,import_type,created_at,total_rows,valid_rows,invalid_rows,duplicate_rows,status")
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: false })
    .limit(10);
  if (error) throw error;
  return data ?? [];
}
