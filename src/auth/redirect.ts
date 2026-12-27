export function safeInternalPath(value: string | null | undefined, origin = window.location.origin) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/onboarding";
  try {
    const parsed = new URL(value, origin);
    if (parsed.origin !== origin || parsed.pathname.startsWith("//")) return "/onboarding";
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return "/onboarding";
  }
}

export function paymentReference(params: URLSearchParams) {
  return params.get("reference") || params.get("trxref");
}

// Existing checkout sessions also return to the original /start link.
export function startDestination(search: string) {
  const reference = paymentReference(new URLSearchParams(search));
  return reference ? "/onboarding?reference=" + encodeURIComponent(reference) : "/signup" + search;
}
