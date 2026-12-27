# mzansiMotorStack

MzansiMotorStack is a dealership operations app for independent South African dealerships. It includes the public product site, a seven-step owner onboarding flow, invited employee acceptance, a clearly isolated sample workspace, and a tenant-scoped Supabase schema for dealership operations.

## Run locally

Use Node.js 22.12+ or 24+ and npm.

```powershell
npm install
npm run dev:demo
```

The demo runs without a Supabase project. Its onboarding progress is stored only in the current browser session, and its dealership dashboard pairs real vehicle photos with illustrative prices, mileage, availability and fictional customer records. Select a car to see the full photo and its Wikimedia Commons credit and licence. Photos may show a different model year or trim. It cannot create real accounts or launch paid services.

## Explore the CRM demo

Open `/demo` and select a buyer under **Needs your attention** or **Leads**. Assign the enquiry to a sample staff member, open the vehicle photo, or complete and reopen the linked task. **My day** and **Overview** share the task state. Ctrl+K or Cmd+K focuses search on Stock, Leads and My day. Refreshing resets demo changes.

**Workspace status** shows the production setup checklist with a sample dealership. **Imports** uses the CSV mapper and review table with built-in examples only. It illustrates common validation and duplicate checks locally and stops before confirmation. **Invite staff** uses the team access form with a fixed example address and local simulation of invitation, revocation and suspension.

The demo bypasses Clerk and the assistant, uses local DM Sans files and never loads dealership records. In demo mode, `/app` workspace routes also redirect to the sample experience. Production still uses protected setup and empty states for operational screens. The populated dashboard, assignment and daily task interactions are design previews.

See the [production-readiness plan](docs/PRODUCTION-READINESS.md) for the ordered migration manifest, Clerk cutover checks, function dependencies, required settings and release blockers. The live inventory, leads, tasks and contact paths have been validated locally. Check the target migration ledger and deployed functions separately. Production onboarding requires approved notices and matching database versions.

## Build and checks

```powershell
npm test
npm run build
```

## Homepage car ads

The original videos are grouped by model in [videos/originals](videos/originals/). The homepage uses the web copies and poster images in [public/marketing/vehicle-videos](public/marketing/vehicle-videos/).

To add an ad, save its web video and poster with the same base name, such as `polo-life.mp4` and `polo-life.jpg`. Use that base name as the `id` in [AdCarousel.tsx](src/marketing/AdCarousel.tsx). The list sets the display order, titles and durations.

## Edit the homepage walkthrough

Run `npm run video:studio` to open `DealershipWalkthrough` in Remotion Studio. Its scenes are in [DealershipWalkthrough.tsx](src/remotion/DealershipWalkthrough.tsx).

Run `npm run video:render` to render the looping MP4 and poster into `public/marketing/`. The homepage serves those files directly.

## Enable MotorStack Assistant

The bottom-left widget is available on the public site and in the live app. Its launcher stays disabled in the CRM demo even when services are configured. With the server connection enabled, free-text answers use OpenRouter Chat Completions through a Supabase Edge Function. Plan prices and cards come from the same source as the pricing page. A reviewed person or demo request is saved to `assistant_enquiries`. No live agent or confirmed appointment is implied.

1. Apply `supabase/migrations/20261108113546_assistant_enquiries_and_history.sql` after the existing Clerk identity migration. Deploy the `motorstack-assistant` Edge Function with `verify_jwt = false`; it verifies signed-in Clerk tokens itself and restricts public requests by origin and database rate limits.
2. Create a key in [OpenRouter](https://openrouter.ai/settings/keys) and set Edge Function secrets `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `ASSISTANT_RATE_LIMIT_SALT` (24+ random characters), `MOTORSTACK_SUPABASE_SECRET_KEY` (the project's `sb_secret_...` key), `APP_ALLOWED_ORIGINS`, `CLERK_SECRET_KEY`, and `CLERK_ISSUER`. Set `OPENROUTER_MODEL=openai/gpt-4.1-mini` to use the model in `.env.example`, or choose another [OpenRouter model that supports structured outputs](https://openrouter.ai/docs/guides/features/structured-outputs). The function requires JSON Schema support from the selected provider and validates every model field. Prices, permissions and submissions stay under application control. Include each exact production site origin in `APP_ALLOWED_ORIGINS`. Supabase reserves the `SUPABASE_` prefix for platform-provided variables, so use the exact `MOTORSTACK_SUPABASE_SECRET_KEY` name here. The function can also use the platform-provided legacy `SUPABASE_SERVICE_ROLE_KEY` when a new secret key has not been configured. Never put the OpenRouter or server secret in a `VITE_*` variable.
3. Set the site's existing `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Clerk settings are needed for private onboarding context and signed-in chat history. Enquiries can be reviewed by the project operator in the Supabase Dashboard; set up an operational notification or queue before promising a response time.
4. Complete and approve the draft privacy notice, operator contact and legal configuration before opening production signup. The assistant history expires after 30 days and enquiry records after 90 days. The function purges expired records on requests; schedule `select public.purge_assistant_expired()` daily with an operator job so deletion continues during periods with no traffic.

The existing onboarding wizard remains the final review and submission path. The chat's compact setup form saves website, social and self versus assisted setup choices only after review. It never marks an onboarding request complete on its own. There is no public vehicle catalogue, so the assistant does not recommend individual cars.

## Key files

- [Customer follow-ups](docs/CUSTOMER-FOLLOW-UPS.md) covers manual tracking in Leads, the WhatsApp and SMS audit, and decisions needed before enabling delivery.
- `src/onboarding/OnboardingWizard.tsx` — owner setup, invitation acceptance, pricing, and appointment-request screens.
- `src/lib/onboarding.ts` — plan totals, setup prices, and quote arithmetic.
- `supabase/migrations/` — linked-project migrations for onboarding, dealership operations, private Storage buckets, row security, and indexes.
- `src/auth/ClerkAuth.tsx` — Clerk screens, protected routes, profile provisioning, and owner team access.
- `supabase/functions/` — Clerk identity/invitation functions and existing payment functions.
- `docs/CLERK-AUTH-SETUP.md` — provider setup, migration, rollback, pricing limits, and manual verification guide.
- `src/lib/database.types.ts` — generated TypeScript types for the live Supabase schema.
- `src/imports/` and [CSV import guide](docs/CSV-IMPORTS.md) — manager CSV templates, mapping, preview, duplicate review and import history.
- `netlify.toml` — static build, SPA route fallback, and baseline response headers.
- `docs/IMPLEMENTATION-STATUS.md` — what works today and what still requires provider configuration or implementation.
- `docs/PRODUCTION-GAP-AUDIT.md` — readiness gaps and launch blockers.
