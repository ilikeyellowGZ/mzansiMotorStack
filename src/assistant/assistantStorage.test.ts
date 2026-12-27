import { beforeEach, describe, expect, it, vi } from "vitest";
import { emptyAnswers } from "../lib/onboarding";
import { saveOnboardingDraft } from "../lib/onboardingRepository";
import { loadThread, saveThread, type AssistantThread } from "./assistantStorage";

const db = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock("../lib/config", () => ({
  appMode: "production",
  supabase: db,
  getProductionClient: () => db,
  serviceTermsVersion: "",
  privacyNoticeVersion: "",
}));

const messages = [{ id: "first", role: "user" as const, text: "Compare plans" }];
const thread: AssistantThread = { threadId: "thread", draft: "Question", messages };
const draft = { currentStep: 2, answers: emptyAnswers };

// Model the column grants in the onboarding and assistant schemas.
// A merge upsert would try to update the conflict keys too.
function mockWrites(exists: boolean, raced = false) {
  const writes: string[] = [];
  db.from.mockImplementation((table: string) => {
    let op = "select";
    const updateKeys = table === "onboarding_drafts" ? ["current_step", "answers", "updated_at"] : ["messages", "draft", "updated_at", "expires_at"];
    const insertKeys = table === "onboarding_drafts" ? ["user_id", "current_step", "answers"] : ["user_id", "thread_id", ...updateKeys];
    function validate(row: object, allowed: string[]) {
      expect(Object.keys(row).filter(key => !allowed.includes(key))).toEqual([]);
    }
    const query = {
      select: () => query, eq: () => query,
      maybeSingle: () => {
        if (table === "profiles") return { data: { id: "profile" } };
        expect(op).toBe("update");
        return { data: exists ? { user_id: "profile", thread_id: "thread" } : null };
      },
      update: (row: object) => {
        op = "update";
        writes.push(table + ".update");
        validate(row, updateKeys);
        return query;
      },
      insert: (row: object) => {
        writes.push(table + ".insert");
        validate(row, insertKeys);
        exists = true;
        return { error: raced ? { code: "23505" } : null };
      },
      upsert: (row: object) => { validate(row, insertKeys); validate(row, updateKeys); },
    };
    return query;
  });
  return writes;
}

describe("browser writes under the published column grants", () => {
  beforeEach(() => {
    db.from.mockReset();
    vi.stubGlobal("sessionStorage", { getItem: vi.fn(), setItem: vi.fn() });
    return () => { vi.unstubAllGlobals(); };
  });
  for (const [table, save] of [
    ["onboarding_drafts", () => saveOnboardingDraft(draft)],
    ["assistant_conversations", () => saveThread("sample", thread)],
  ] as const) {
    it(table + " inserts only on a missing row", async () => {
      const writes = mockWrites(false);
      await save();
      expect(writes).toEqual([table + ".update", table + ".insert"]);
    });
    it(table + " updates without changing identity columns", async () => {
      const writes = mockWrites(true);
      await save();
      expect(writes).toEqual([table + ".update"]);
    });
    it(table + " retries a concurrent first save once", async () => {
      const writes = mockWrites(false, true);
      await save();
      expect(writes).toEqual([table + ".update", table + ".insert", table + ".update"]);
    });
  }
  it("keeps anonymous threads in session storage", async () => {
    await saveThread("anonymous", thread);
    expect(sessionStorage.setItem).toHaveBeenCalledOnce();
    expect(db.from).not.toHaveBeenCalled();
  });
  it("preserves the session draft if remote history cannot be loaded", async () => {
    vi.mocked(sessionStorage.getItem).mockReturnValue(JSON.stringify({ ...thread, savedAt: Date.now() }));
    db.from.mockImplementation(() => { throw new Error("offline"); });
    expect(await loadThread("sample")).toMatchObject(thread);
  });
});
