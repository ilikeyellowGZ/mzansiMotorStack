import type { SupabaseClient } from "@supabase/supabase-js";
import { appMode, supabase } from "../lib/config";
import { saveOwnedRow } from "../lib/saveOwnedRow";
import type { ChatReply } from "./assistantApi";

// The generated Database type reflects the currently deployed schema. Remove
// this narrow cast after the assistant migration is applied and types regenerate.

export type ChatItem = { id: string; role: "user" | "assistant"; text: string; sources?: ChatReply["sources"]; plan?: ChatReply["plan"]; setupFees?: ChatReply["setupFees"] };
export type AssistantThread = { threadId: string; messages: ChatItem[]; draft: string; savedAt?: number };
const prefix = "mzansimotorstack.assistant.v1.";
export function clearSessionThread(identity: string) { sessionStorage.removeItem(prefix + identity); }

function readSession(identity: string): AssistantThread | null {
  try {
    const raw = sessionStorage.getItem(prefix + identity);
    if (!raw) return null;
    const thread = JSON.parse(raw) as AssistantThread;
    if (!thread.savedAt || Date.now() - thread.savedAt > 30 * 86400_000) {
      clearSessionThread(identity);
      return null;
    }
    return thread;
  } catch { return null; }
}

export async function loadThread(identity: string): Promise<AssistantThread | null> {
  try {
    return await loadSavedThread(identity);
  } catch {
    return readSession(identity);
  }
}

async function loadSavedThread(identity: string): Promise<AssistantThread | null> {
  if (identity === "anonymous" || appMode !== "production" || !supabase) return readSession(identity);
  const { data: profile } = await supabase.from("profiles").select("id").eq("clerk_user_id", identity).maybeSingle();
  if (!profile) return readSession(identity);
  const db = supabase as unknown as SupabaseClient;
  const { data, error } = await db.from("assistant_conversations")
    .select("thread_id,messages,draft").eq("user_id", profile.id).gt("expires_at", new Date().toISOString())
    .order("updated_at", { ascending: false }).limit(1).maybeSingle();
  if (error) throw error;
  if (!data) return readSession(identity);
  return { threadId: data.thread_id, messages: data.messages as ChatItem[], draft: data.draft };
}

export async function saveThread(identity: string, thread: AssistantThread) {
  sessionStorage.setItem(prefix + identity, JSON.stringify({ ...thread, messages: thread.messages.slice(-40), savedAt: Date.now() }));
  if (identity === "anonymous" || appMode !== "production" || !supabase) return;
  const { data: profile } = await supabase.from("profiles").select("id").eq("clerk_user_id", identity).maybeSingle();
  if (!profile) return;
  const db = supabase as unknown as SupabaseClient;
  // The database trigger maintains updated_at and expires_at.
  const fields = { messages: thread.messages.slice(-40), draft: thread.draft.slice(0, 800) };
  await saveOwnedRow(
    () => db.from("assistant_conversations").update(fields)
      .eq("user_id", profile.id).eq("thread_id", thread.threadId).select("thread_id").maybeSingle(),
    () => db.from("assistant_conversations").insert({ user_id: profile.id, thread_id: thread.threadId, ...fields }),
  );
}
