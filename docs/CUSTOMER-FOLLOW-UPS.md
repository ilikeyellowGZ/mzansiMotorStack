# Customer follow-ups by WhatsApp and SMS

## What is available

The local application can track customer follow-ups without a messaging service. In **Leads → Follow-up**, an owner or manager of an active dealership can record the buyer’s preferred channel for that enquiry and set, change or clear the next follow-up time in South African time. A date is a reminder on the lead record. Use **Add task** separately to assign work. No message, booking, delivery event, notification or automated job is created. SMS is tracking only. No SMS provider or credentials are needed.

The editor uses the existing Clerk session, Supabase client, lead table and role policies. It requests a single non-archived lead by organization and ID and writes only changed fields. A changed `updated_at` blocks a stale save. The [existing release plan](PRODUCTION-READINESS.md) covers the required Clerk migration and the live workspace migration, including the active-organization policy, timestamp trigger and page RPC. No new migration, credentials, Edge Function or package is needed for this editor. Hosted availability remains unverified.

## Evidence in the repository

| Source | Findings |
| --- | --- |
| [Tutorial transcript](../src/marketing/HeroTutorial.tsx) and [walkthrough](../src/remotion/DealershipWalkthrough.tsx) | Sample WhatsApp follow-up offers a test drive, a buyer replies and a booking appears. Sample SMS arrives two hours before the drive with a delivered indicator. These are illustrations. Timing, reply interpretation and booking authority need product approval. |
| [Catalog](../supabase/functions/_shared/productCatalog.ts) and [pricing](../src/App.tsx) | The marketing Growth plan describes WhatsApp, SMS and email workflows. The site advertises website WhatsApp integration, managed Meta ads and possible usage charges. Onboarding uses a separate CRM catalog. Neither a channel entitlement nor a zero-cost quota follows from the plan name. |
| [Onboarding](../src/onboarding/OnboardingWizard.tsx) and [pricing migration](../supabase/migrations/20261204141343_update_entry_pricing.sql) | WhatsApp buttons and contact import assistance are discussed. WhatsApp history extraction is excluded. Messaging allowances remain unconfigured. |
| [Operational schema](../supabase/migrations/20261107195417_dealership_operational_schema.sql) and [CSV RPC](../supabase/migrations/20261203111639_csv_data_import.sql) | WhatsApp is a lead source. SMS is absent from the source enumeration. Both are preferred contact channels and activity types. There are separate opt-in flags and timestamps for each marketing channel. Appointment confirmation and reminder timestamps and staff notification preferences exist. Staff preferences are separate from buyer permissions. |
| [Workspace SQL](../supabase/migrations/20261227183710_live_workspace_and_contact.sql) and [Clerk policies](../supabase/migrations/20261107210000_clerk_third_party_identity.sql) | The lead list checks both the reply flag and the capture timestamp. Legacy rows can have a default true flag with no timestamp. Salespeople can read assigned leads and have limited activity-record permissions. Lead updates remain manager or owner operations. |

No messaging provider client, outbound worker, inbound callback, delivery receipt consumer, scheduling job, or sender-to-dealership mapping for these channels was found. The assistant enquiry endpoint stores operator requests. Its phone field gives no authority to send customer follow-ups. Advertising integration, social links and Clerk authentication do not supply a messaging connection.

## Dealership WhatsApp setup

**Leads → WhatsApp setup** opens a read-only prerequisites panel. Setup is optional for each dealership. The only supported state is **unconfigured**, with opt-in and delivery unavailable. Opening the panel does not enroll anyone. The platform operator’s personal account and phone number have no role. No shared sender, token input, authorization link, saved connection, SMS fallback or send endpoint exists.

1. [AppShell](../src/App.tsx) uses the Clerk identity and selects the first organization visible through Supabase row-level security, ordered by creation time and ID. The named workspace must be active. There is no tenant switcher.
2. [WorkspaceRecords](../src/workspace/WorkspaceRecords.tsx) shows the control only on the live Leads page when the authenticated `workspace_page` response confirms manager access. This includes active owners and managers. Preview and salesperson views have no setup control.
3. Opening or retrying [the panel](../src/workspace/WhatsAppSetup.tsx) [rechecks](../src/workspace/reviewWhatsAppSetup.ts) `is_organization_manager` for that organization, then reads only its ID, name and activation status. Denials, mismatches and errors leave connection unavailable. No raw provider or database error is presented. These reads authorize a review only. Future server operations must independently authorize each action.
4. The buyer’s channel preference, permission to answer an enquiry, channel marketing consent and dealership authorization are separate decisions. None enables the others.

## Blockers before opt-in or delivery

**Current contract.** The template names and application sources declare no WhatsApp, Meta messaging or SMS provider settings. There is no missing messaging key that can turn on sending in the present build. The existing browser session uses `VITE_APP_MODE`, `VITE_CLERK_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Keep all messaging credentials outside Cloudflare frontend builds, client logs and browser-readable tables.

**Dealership onboarding.** Each participating dealership must explicitly authorize its own WhatsApp Business account and number. The project lacks an approved onboarding flow, a server-side callback and authorization exchange, and a verified mapping between the initiating Clerk member, organization, business account and sender. Require single-use, expiring state bound to the initiating session and dealership, role checks at both ends, verified sender ownership, prevention of cross-tenant reuse, and cancellation, disconnect and revocation handling. No Meta account or live provider terms were inspected.

**Credential isolation.** The `organization_social_profiles` table is readable and writable by dealership managers. Its authorization labels cannot prove a WhatsApp connection. Project-wide Edge Function secrets alone do not implement a tenant credential lifecycle. A protected server-only store must isolate grants per dealership with least-privilege retrieval, rotation, expiry, revocation and redacted audit records. Return only sanitized connection metadata to authorized clients. Never accept tokens through the UI or place them in browser storage, URLs, application logs or client-accessible tables.

**Service replies only.** The intended scope is eligible no-charge customer-service replies. No guaranteed quota is assumed. Before every dispatch, the server must have verified inbound events for the exact dealership sender and recipient, an open customer-service window, purpose-specific permission, current provider-wide usage including activity outside this app, and reliable evidence that billing permits the reply without charges. Missing, stale or contradictory evidence must block dispatch. Local counters and appointment dates cannot establish eligibility. If the provider cannot supply reliable evidence or enforce the cost boundary, delivery stays disabled. Business-initiated templates can incur charges and remain excluded, including proactive reminders. No SMS delivery is in scope.

The following names are a **proposed application convention only if direct Meta is selected**. They have no current code consumers. Confirm the chosen integration’s actual requirements before adopting any of them.

| Proposed name | Proposed destination and purpose |
| --- | --- |
| Per-dealership authorization grant | A server-only store bound to the verified dealership and sender. Do not configure a global WhatsApp access token. |
| `META_APP_SECRET` | Supabase Edge Function secret for validating signed provider callbacks. |
| `META_WEBHOOK_VERIFY_TOKEN` | Supabase Edge Function secret matched to the Meta app webhook subscription challenge. This check alone cannot authenticate event payloads. |
| `META_WHATSAPP_PHONE_NUMBER_ID`, `META_WHATSAPP_BUSINESS_ACCOUNT_ID` | Obtain identifiers from the approved Meta business account. Map them to the correct organization in restricted server-side configuration. The business account ID is for account management where required. |
| `META_GRAPH_API_VERSION` | Server-side configuration for the supported API version verified during implementation. |

For a partner connection, use the partner’s documented authentication and webhook contract. Do not provision both paths by default.

## Proposed activation order after approval

1. **Define the service reply workflow.** Approve who may answer an inbound customer request, how it is matched to the buyer, retention and dispute handling. Exclude proactive templates and SMS delivery.
2. **Define authorization and consent.** Keep tenant and assigned-lead rules in force. Recheck active membership, workspace, sender ownership, recipient number and purpose-specific permission on the server. Treat source, preferred channel, permission to answer an enquiry and channel-specific marketing opt-in separately. Require verifiable permission for the intended use and honor opt-outs. Stop when evidence is missing or conflicting. Never infer permission from imported contacts, public contact submissions or an AI response.
3. **Prepare provider access only after selection.** Confirm requirements against the chosen provider's current documentation in an authorized session. Keep development and production isolated. Use protected sender mappings and only the credentials needed by each server component. Verify the existing Clerk identity checks and Supabase role policies before enabling writes.
4. **Implement the missing server path.** Use an authenticated action to request a follow-up, a private queue and worker for approved sends, and authenticated provider callbacks for replies and delivery status. Resolve the organization from trusted sender mappings. Reject unverifiable, replayed or cross-tenant events. Use stable deduplication IDs, bounded retries and a final eligibility check immediately before dispatch. Recheck changed dates, cancellations and withdrawals. Distinguish queued, accepted, delivered and failed states. Keep credentials, raw provider bodies and unnecessary buyer details out of logs.
5. **Validate in stages.** First use synthetic records and mocked callbacks for permission failures, duplicate events, delayed receipts, stale updates, disabled senders, cancellation and cost limits. Provider sandbox checks, staging integration and any actual delivery require separate approval. Verify a production cost ceiling and an operator who can stop dispatch before enabling any live sender.
6. **Release and recovery.** Deploy reviewed storage and server changes before enabling frontend controls. Only explicitly enrolled dealerships qualify. Monitor aggregate failures, opt-outs, duplicates and costs. On unexpected sends, tenant mismatch or charges, stop dispatch, pause queued work, preserve minimal audit evidence and reconcile provider receipts before retrying. A delivered message cannot be withdrawn by rolling back the application.
