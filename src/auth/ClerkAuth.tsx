import { useEffect, useMemo, useState } from "react";
import { Sparkles } from "lucide-react";
import { Logout } from "../brand/CrmIcons";
import { SignIn, SignUp, UserProfile, useAuth, useUser, useClerk } from "@clerk/react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { hasClerkConfig, hasSupabaseConfig, setClerkAccessTokenProvider, supabase } from "../lib/config";
import { safeInternalPath } from "./redirect";
import { Brand } from "../brand/Brand";
import "./auth-entry.css";

const appearance = {
  variables: {
    colorPrimary: "#24352f",
    colorText: "#18211e",
    colorTextSecondary: "#59635e",
    colorBackground: "#ffffff",
    colorInputBackground: "#ffffff",
    colorInputText: "#18211e",
    borderRadius: "0.75rem",
    fontFamily: "DM Sans, system-ui, sans-serif",
  },
  elements: {
    card: "clerk-card",
    formButtonPrimary: "clerk-primary-button",
    footer: "clerk-footer",
  },
};

const authEntryAppearance = {
  variables: {
    colorPrimary: "var(--pine)",
    colorPrimaryForeground: "var(--surface)",
    colorBackground: "var(--paper)",
    colorForeground: "var(--ink)",
    colorMutedForeground: "var(--ink-soft)",
    colorInput: "var(--surface)",
    colorInputForeground: "var(--ink)",
    colorNeutral: "var(--ink)",
    colorRing: "var(--pine)",
    colorDanger: "var(--color-error)",
    fontSize: "var(--type-14)",
    fontFamily: "inherit",
  },
  options: {
    elevation: "flush",
    socialButtonsPlacement: "bottom",
    socialButtonsVariant: "blockButton",
  },
} as const satisfies React.ComponentProps<typeof SignIn>["appearance"];

export function ClerkSupabaseBridge() {
  const { getToken, userId, isLoaded } = useAuth();
  const provider = useMemo(() => async () => isLoaded && userId ? getToken() : null, [getToken, isLoaded, userId]);

  useEffect(() => {
    setClerkAccessTokenProvider(provider);
    return () => setClerkAccessTokenProvider(null);
  }, [provider]);

  useEffect(() => {
    if (!supabase) return;
    // A user switch or logout must not retain channels authenticated as the previous session.
    void supabase.removeAllChannels();
  }, [userId]);

  return null;
}

export function ClerkSetupRequired() {
  return (
    <main className="auth-config-required">
      <div className="auth-config-card">
        <Brand />
        <h1>Sign-in setup is required</h1>
        <p>Add the Clerk publishable key and Supabase project values to the site environment, then reload.</p>
        <code>VITE_CLERK_PUBLISHABLE_KEY</code>
        <code>VITE_SUPABASE_URL</code>
        <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>
      </div>
    </main>
  );
}

export type AuthMode = "login" | "signup";

export function AuthEntryPage({ mode }: { mode: AuthMode }) {
  const [searchParams] = useSearchParams();
  const redirectUrl = safeInternalPath(searchParams.get("redirect_url"));
  const isSignIn = mode === "login";
  const returnQuery = searchParams.has("redirect_url") ? "?redirect_url=" + encodeURIComponent(redirectUrl) : "";
  const formProps = {
    routing: "path" as const,
    forceRedirectUrl: redirectUrl,
    fallbackRedirectUrl: redirectUrl,
    appearance: authEntryAppearance,
    fallback: <p className="auth-entry-status" role="status">Loading {isSignIn ? "sign-in" : "sign-up"}…</p>,
  };

  return (
    <main className="auth-entry-page">
      <div className="auth-entry-layout">
        <section className="auth-entry-content" aria-labelledby="auth-entry-heading">
          <Brand compact className="brand-compact auth-entry-brand" />
          <h1 id="auth-entry-heading">{isSignIn ? "Welcome back!" : "Create your account"}</h1>
          <p className="auth-entry-intro">
            {isSignIn
              ? "Sign in to your MzansiMotorStack workspace."
              : "Verify your email to continue to dealership setup."}
          </p>
          {!hasClerkConfig || !hasSupabaseConfig ? (
            <div className="auth-entry-unavailable">
              <h2>{isSignIn ? "Sign-in setup is required" : "Sign-up setup is required"}</h2>
              <p>Configure Clerk and Supabase for this site before signing in or creating an account.</p>
              <Link to="/demo">Explore the demo</Link>
            </div>
          ) : isSignIn ? (
            <SignIn {...formProps} path="/login" signUpUrl={"/signup" + returnQuery} signUpForceRedirectUrl={redirectUrl} />
          ) : (
            <SignUp {...formProps} path="/signup" signInUrl={"/login" + returnQuery} signInForceRedirectUrl={redirectUrl} />
          )}
        </section>

        <aside className="auth-team" aria-labelledby="auth-team-heading">
          {isSignIn ? (
            <img src="/marketing/login-showroom.webp" alt="Green coupe in a sunlit showroom overlooking Table Mountain" />
          ) : (
            <img src="/marketing/sales-team.webp" alt="Three car ad presenters together in a showroom" />
          )}
          <div>
            <span className="auth-team-disclosure">
              <Sparkles size={16} aria-hidden="true" /> {isSignIn ? "AI-generated showroom" : "AI-generated presenters"}
            </span>
            <h2 id="auth-team-heading">{isSignIn ? "Your dealership at a glance" : "One workspace for your sales team"}</h2>
            <p>{isSignIn
              ? "Check your stock, review new enquiries and see who needs a call today."
              : "See which cars are available, who’s helping each buyer and when to follow up."}</p>
          </div>
        </aside>
      </div>
    </main>
  );
}

export function AccountPage() {
  if (!hasClerkConfig) return <ClerkSetupRequired />;
  return <main className="clerk-account-page"><Brand to="/app" /><UserProfile routing="path" path="/account" appearance={appearance} /></main>;
}

export function ClerkLogoutButton() {
  const clerk = useClerk();
  return <button onClick={() => void clerk.signOut({ redirectUrl: "/login" })}><Logout size={18} /> Sign out</button>;
}

export function AcceptInvitePage() {
  if (!hasClerkConfig || !hasSupabaseConfig) return <ClerkSetupRequired />;
  return <AcceptInvitePageConfigured />;
}

function AcceptInvitePageConfigured() {
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token") ?? "";
  const [status, setStatus] = useState("Checking your invitation…");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !token) return;
    let active = true;
    void (async () => {
      try {
        if (user?.primaryEmailAddress?.verification?.status !== "verified") {
          setStatus("Verify your email address in Clerk, then return to this invitation.");
          return;
        }
        if (!supabase) throw new Error("The Supabase project is not configured.");
        const provision = await supabase.functions.invoke("provision-clerk-profile", { body: {} });
        if (!active) return;
        if (provision.error) throw provision.error;
        const result = await supabase.functions.invoke("accept-clerk-invitation", { body: { token } });
        if (result.error) {
          const response = (result.error as Error & { context?: Response }).context;
          const body = response instanceof Response ? await response.clone().json().catch(() => ({})) : {};
          throw new Error(body.error ?? result.error.message);
        }
        if (active) {
          setStatus("Invitation accepted. Opening your dealership…");
          navigate("/app", { replace: true });
        }
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : "We couldn’t accept this invitation.");
      }
    })();
    return () => { active = false; };
  }, [isLoaded, isSignedIn, token, user?.id, user?.primaryEmailAddress?.verification?.status, navigate]);

  if (!isLoaded) return <main className="route-loading" role="status">Checking your sign-in…</main>;
  if (!token && params.get("pending") === "1") return <main className="clerk-auth-page"><Brand /><h1>Check your email</h1><p>You have a pending dealership invitation. Open the link in the invitation email while signed in with the invited address.</p><Link to="/account">Manage account</Link></main>;
  if (!token) return <main className="clerk-auth-page"><Brand /><h1>Open your invitation link</h1><p>This link is missing its secure invitation token. Ask the dealership owner to send a new invitation.</p><Link className="button button-dark" to="/login">Sign in</Link></main>;
  if (!isSignedIn) return <main className="clerk-auth-page"><Brand /><h1>Accept your invitation</h1><p>Sign in with the invited email address, or create an account to continue.</p><SignIn routing="hash" signUpUrl={`/signup?redirect_url=${encodeURIComponent(`/accept-invite?token=${encodeURIComponent(token)}`)}`} signUpForceRedirectUrl={`/accept-invite?token=${encodeURIComponent(token)}`} fallbackRedirectUrl={`/accept-invite?token=${encodeURIComponent(token)}`} appearance={appearance} /></main>;
  return <main className="clerk-auth-page"><Brand /><h1>Accept your invitation</h1><p role={error ? "alert" : "status"}>{error || status}</p>{error && <p>Check that you are signed in with the invited verified email. Expired, revoked, and already used links need a new invitation.</p>}<Link className="button button-dark" to="/account">Manage account</Link></main>;
}

type TeamRole = "manager" | "salesperson";
export type Member = { user_id: string; role: string; status: string };
export type Invitation = { id: string; email: string; role: string; status: string; expires_at: string };

export function InviteStaffPage() {
  const [email, setEmail] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const refreshTeam = async (orgId: string) => {
    if (!supabase) return;
    const [membershipResult, invitationResult] = await Promise.all([
      supabase.from("organization_memberships").select("user_id,role,status").eq("organization_id", orgId),
      supabase.from("organization_invitations").select("id,email,role,status,expires_at").eq("organization_id", orgId).order("created_at", { ascending: false }),
    ]);
    if (membershipResult.error) throw membershipResult.error;
    if (invitationResult.error) throw invitationResult.error;
    setMembers(membershipResult.data ?? []);
    setInvitations(invitationResult.data ?? []);
  };

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        if (!supabase) throw new Error("Supabase is not configured.");
        const { data: profile, error: profileError } = await supabase.from("profiles").select("id").single();
        if (profileError) throw profileError;
        const { data, error: queryError } = await supabase.from("organization_memberships").select("organization_id")
          .eq("user_id", profile.id).eq("role", "owner").eq("status", "active").limit(1).maybeSingle();
        if (queryError) throw queryError;
        if (!data) { if (active) setError("Only an active dealership owner can manage team access."); return; }
        if (!active) return;
        setOrganizationId(data.organization_id);
        await refreshTeam(data.organization_id);
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : "We couldn?t load team access.");
      }
    })();
    return () => { active = false; };
  }, []);

  const responseError = async (invokeError: Error) => {
    const response = (invokeError as Error & { context?: Response }).context;
    const body = response instanceof Response ? await response.clone().json().catch(() => ({})) : {};
    return body.error ?? invokeError.message;
  };

  const sendInvitation = async (role: TeamRole) => {
    setBusy(true); setError(""); setNotice("");
    try {
      if (!supabase || !organizationId) throw new Error("No owner dealership is available for this account");
      const { error: invokeError } = await supabase.functions.invoke("create-clerk-invitation", { body: { organizationId, email: email.trim().toLowerCase(), role } });
      if (invokeError) throw new Error(await responseError(invokeError));
      setNotice(`Invitation sent to ${email.trim().toLowerCase()}.`); setEmail("");
      await refreshTeam(organizationId);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "We couldn?t send the invitation."); }
    finally { setBusy(false); }
  };

  const revokeInvitation = async (invitationId: string) => {
    if (!supabase || !organizationId) return;
    setBusy(true); setError("");
    try {
      const { error: invokeError } = await supabase.functions.invoke("revoke-clerk-invitation", { body: { invitationId, organizationId } });
      if (invokeError) throw new Error(await responseError(invokeError));
      setNotice("Invitation revoked."); await refreshTeam(organizationId);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "We couldn?t revoke that invitation."); }
    finally { setBusy(false); }
  };

  const suspendMember = async (profileId: string) => {
    if (!supabase || !organizationId) return;
    setBusy(true); setError("");
    try {
      const { error: rpcError } = await supabase.rpc("suspend_dealership_member", { p_organization_id: organizationId, p_member_profile_id: profileId });
      if (rpcError) throw rpcError;
      setNotice("Team member access suspended."); await refreshTeam(organizationId);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "We couldn?t suspend this membership."); }
    finally { setBusy(false); }
  };

  return <TeamAccess members={members} invitations={invitations} email={email} setEmail={setEmail}
    busy={busy} canInvite={Boolean(organizationId)} notice={notice} error={error}
    sendInvitation={sendInvitation} suspendMember={suspendMember} revokeInvitation={revokeInvitation} />;
}

// Presentation only. The preview supplies local handlers and never mounts InviteStaffPage.
export function TeamAccess({ members, invitations, email, setEmail, busy, canInvite, notice, error,
  sendInvitation, suspendMember, revokeInvitation }: {
  members: Member[];
  invitations: Invitation[];
  email: string;
  setEmail?: (value: string) => void;
  busy: boolean;
  canInvite: boolean;
  notice: string;
  error?: string;
  sendInvitation: (role: TeamRole) => void;
  suspendMember: (id: string) => void;
  revokeInvitation: (id: string) => void;
}) {
  const preview = !setEmail;
  const [role, setRole] = useState<TeamRole>("salesperson");
  const home = preview ? "/demo" : "/app";
  return <main className="clerk-auth-page team-page">
    <Brand to={preview ? "/" : "/app"} />
    <p className="auth-kicker">TEAM ACCESS</p><h1>Manage dealership access</h1>
    <p>{preview ? "Preview workspace · Sample team only. No email is sent and no real access changes." : "Only an active owner can issue invitations or suspend a team membership. Invitation links expire after seven days."}</p>
    {error && <p className="inline-notice wizard-error" role="alert">{error}</p>}
    {notice && <p className="inline-notice" role="status">{notice}</p>}
    <form className="team-invite-form" onSubmit={event => { event.preventDefault(); if (canInvite && !busy) sendInvitation(role); }}>
      <label className="field"><span>Work email</span><input type="email" autoComplete={preview ? "off" : "email"} readOnly={preview} required value={email} onChange={(event) => setEmail?.(event.target.value)} /></label>
      <label className="field"><span>Role</span><select value={role} onChange={(event) => setRole(event.target.value as "manager" | "salesperson")}><option value="salesperson">Salesperson</option><option value="manager">Manager</option></select></label>
      <button className="button button-primary form-submit" type="submit" disabled={busy || !canInvite}>{busy ? "Working…" : preview ? "Simulate invitation" : "Send invitation"}</button>
    </form>
    <section className="team-list" aria-labelledby="members-heading"><h2 id="members-heading">Memberships</h2>{members.length ? members.map((member) => <div className="team-row" key={member.user_id}><span><b>{member.role === "owner" ? "Owner" : member.role === "manager" ? "Manager" : "Salesperson"}</b><small>{member.status === "active" ? "Active" : "Suspended"}</small></span>{member.role !== "owner" && member.status === "active" && <button className="button button-outline" disabled={busy} onClick={() => void suspendMember(member.user_id)}>Suspend access</button>}</div>) : <p>Loading memberships…</p>}</section>
    <section className="team-list" aria-labelledby="invitations-heading"><h2 id="invitations-heading">Invitations</h2>{invitations.length ? invitations.map((invitation) => <div className="team-row" key={invitation.id}><span><b>{invitation.email}</b><small>{invitation.role} · {invitation.status} · expires {new Date(invitation.expires_at).toLocaleDateString()}</small></span>{invitation.status === "pending" && <button className="button button-outline" disabled={busy} onClick={() => void revokeInvitation(invitation.id)}>Revoke</button>}</div>) : <p>No invitations yet.</p>}</section>
    <p><Link to={home}>Return to your workspace</Link></p>
  </main>;
}

export function ClerkProtected({ children }: { children: React.ReactNode }) {
  if (!hasClerkConfig || !hasSupabaseConfig) return <ClerkSetupRequired />;
  return <ClerkProtectedSession>{children}</ClerkProtectedSession>;
}

function ClerkProtectedSession({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const location = useLocation();
  const [preparedFor, setPreparedFor] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [provisionError, setProvisionError] = useState("");
  useEffect(() => {
    if (!isLoaded || !isSignedIn || !userId) return;
    let active = true;
    setPreparedFor(null);
    setProvisionError("");
    if (!supabase) {
      setProvisionError("Supabase is not configured. Add the project URL and publishable key, then reload.");
      return;
    }
    void supabase.functions.invoke("provision-clerk-profile", { body: {} }).then(({ error }) => {
      if (!active) return;
      if (!error) {
        setPreparedFor(userId);
        return;
      }
      const status = (error as { context?: Response }).context?.status;
      setProvisionError(status === 401
        ? "Check your sign-in and verify your primary email address before trying again."
        : status === 503
          ? "Profile setup is not configured. Please contact the site administrator."
          : "We couldn’t prepare your dealership profile. Please try again.");
    }).catch(() => {
      if (active) setProvisionError("We couldn’t prepare your secure dealership profile. Check your connection and retry.");
    });
    return () => { active = false; };
  }, [attempt, isLoaded, isSignedIn, userId]);
  if (!isLoaded) return <main className="route-loading" role="status">Checking your sign-in…</main>;
  if (!isSignedIn) {
    const returnPath = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?redirect_url=${encodeURIComponent(safeInternalPath(returnPath))}`} replace />;
  }
  if (provisionError) return <main className="clerk-auth-page">
    <h1>Account setup is incomplete</h1>
    <p role="alert">{provisionError}</p>
    <button className="button button-primary" onClick={() => setAttempt(value => value + 1)}>Try again</button>
  </main>;
  if (!userId || preparedFor !== userId) return <main className="route-loading" role="status">Securing your account…</main>;
  return children;
}

