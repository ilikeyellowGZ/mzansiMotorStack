import { getProductionClient } from "../lib/config";

// Only the current dealership's setup prerequisites can be reviewed.
// Neither a lead preference nor a browser-editable social profile proves
// authorization from Meta. There is no enrollment or delivery operation.
export async function reviewWhatsAppSetup(org: string) {
  if (!org.trim()) throw new Error("Workspace unavailable");
  const db = getProductionClient();
  const access = await db.rpc("is_organization_manager", { p_organization_id: org });
  if (access.error || access.data !== true) throw new Error("Manager access unavailable");

  const { data, error } = await db.from("organizations")
    .select("id,name,onboarding_status").eq("id", org).maybeSingle();
  if (error || data?.id !== org || data.onboarding_status !== "active" ||
      typeof data.name !== "string" || !data.name.trim()) {
    throw new Error("Workspace unavailable");
  }
  return {
    organizationId: org,
    organizationName: data.name,
    connection: "unconfigured",
    canOptIn: false,
    canSend: false,
  } as const;
}
