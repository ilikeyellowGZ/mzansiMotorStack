// A merge upsert would include the owner and conflict keys in the UPDATE.
// The browser can insert those keys, but may only update editable columns.
export async function saveOwnedRow(
  update: () => PromiseLike<{ data: unknown; error: unknown }>,
  insert: () => PromiseLike<{ error: { code: string } | null }>,
) {
  const existing = await update();
  if (existing.error) throw existing.error;
  if (existing.data) return;

  const created = await insert();
  if (!created.error) return;
  if (created.error.code !== "23505") throw created.error;

  // Another tab may have saved the first draft since the initial update.
  const retry = await update();
  if (retry.error) throw retry.error;
  if (!retry.data) throw created.error;
}
