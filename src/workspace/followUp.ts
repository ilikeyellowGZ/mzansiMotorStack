import { getProductionClient } from "../lib/config";
import type { Database } from "../lib/database.types";

// A lead's recorded preference is separate from its source and from customer marketing consent.
export const contactChannels = {
  whatsapp: "WhatsApp",
  sms: "SMS",
  phone: "Phone",
  email: "Email",
  no_preference: "No preference",
} as const;

export type FollowUp = Pick<Database["public"]["Tables"]["leads"]["Row"],
  "id" | "organization_id" | "updated_at" | "preferred_contact_channel" | "follow_up_at">;

export async function loadFollowUp(org: string, id: string): Promise<FollowUp> {
  const { data, error } = await getProductionClient().from("leads")
    .select("id,organization_id,updated_at,preferred_contact_channel,follow_up_at")
    .eq("organization_id", org).eq("id", id).is("archived_at", null).single();
  if (error) throw error;
  if (!data || data.id !== id || data.organization_id !== org || !data.updated_at) {
    throw new Error("Follow-up unavailable");
  }
  return data;
}

// The workspace uses South African wall time, regardless of the browser's time zone.
export function followUpTime(instant: string | null) {
  if (!instant) return "";
  return new Date(Date.parse(instant) + 2 * 60 * 60 * 1000).toISOString().slice(0, 16);
}

export async function saveFollowUp(org: string, lead: FollowUp, channel: string, localTime: string) {
  if (org !== lead.organization_id || !lead.updated_at ||
      (channel !== "" && !Object.hasOwn(contactChannels, channel))) {
    throw new Error("Invalid follow-up");
  }
  const changes: Partial<Pick<FollowUp, "preferred_contact_channel" | "follow_up_at">> = {};
  if (channel !== (lead.preferred_contact_channel ?? "")) {
    changes.preferred_contact_channel = channel || null;
  }
  if (localTime !== followUpTime(lead.follow_up_at)) {
    const time = localTime ? new Date(localTime + "+02:00").toISOString() : null;
    if (followUpTime(time) !== localTime) throw new Error("Invalid follow-up time");
    changes.follow_up_at = time;
  }
  if (!Object.keys(changes).length) return;

  const { data, error } = await getProductionClient().from("leads").update(changes)
    .eq("organization_id", org).eq("id", lead.id).is("archived_at", null)
    .eq("updated_at", lead.updated_at).select("id").single();
  if (error) throw error;
  if (data?.id !== lead.id) throw new Error("Unconfirmed follow-up");
}
