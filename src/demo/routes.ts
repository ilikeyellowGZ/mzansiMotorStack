import { matchPath } from "react-router-dom";

// Use the same route matching as React Router, including case and trailing slashes.
export function isDemoWorkspace(path: string, mode: string) {
  return Boolean(matchPath("/demo/*", path) || (mode === "demo" && matchPath("/app/*", path)));
}
