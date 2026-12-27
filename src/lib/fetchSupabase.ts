// The payment endpoints accept the SDK's auth and content headers but not
// its optional client metadata. Keep all other Supabase requests unchanged.
export const fetchSupabase: typeof fetch = (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  if (!/\/functions\/v1\/paystack-(checkout|verify)(?:\?|$)/.test(url)) {
    return fetch(input, init);
  }
  const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
  headers.delete("x-client-info");
  return fetch(input, { ...init, headers });
};
