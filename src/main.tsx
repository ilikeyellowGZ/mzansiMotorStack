import React from "react";
import ReactDOM from "react-dom/client";
import { isDemoWorkspace } from "./demo/routes";
import { BrowserRouter, useLocation } from "react-router-dom";
import { ClerkProvider } from "@clerk/react";
import App from "./App";
import { appMode, clerkPublishableKey, hasClerkConfig } from "./lib/config";
import { ClerkSupabaseBridge } from "./auth/ClerkAuth";
import "./styles.css";
import "./brand/brand.css";
import "./mobile.css";
import "./demo/workspace.css";

if (import.meta.env.DEV && !isDemoWorkspace(window.location.pathname, appMode)) {
  import("react-grab");
  import("react-scan");
}

function Application() {
  const { pathname } = useLocation();
  if (isDemoWorkspace(pathname, appMode)) return <div className="demo-workspace"><App /></div>;
  return <>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400..1000&display=swap" />
    {hasClerkConfig ? (
      <ClerkProvider publishableKey={clerkPublishableKey}>
        <ClerkSupabaseBridge />
        <App />
      </ClerkProvider>
    ) : <App />}
  </>;
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Application />
    </BrowserRouter>
  </React.StrictMode>,
);
