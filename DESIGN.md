# MzansiMotorStack design system

## 1. Product direction

An operations workspace and public site for independent South African dealerships. The landing page sets the visual direction for the product. Use the supplied wordmark, warm paper and white surfaces, pine and lime actions, sentence-case typography, quiet borders and rounded controls.

### Public site and workspace

The [Gradia reference](https://gradia.framer.website/) informs the centered two-line headline, softly textured backdrop, image-led feature grid and quiet FAQ. Use the MzansiMotorStack palette, wordmark and original dealership imagery. Keep the homepage centered within a 1,200px content measure with a full-width backdrop, a 42–68px sentence-case display scale, 16–20px body type, and pill-shaped public actions. The hero uses mint and amber atmospheric accents, and the setup section uses pine with high-contrast text. Vehicle ad and CRM previews carry explicit sample labels. The feature cards stack on narrow screens, and the existing public menu provides access to the CRM, car ads, setup and pricing. Use the existing focus and feedback tokens, with native disclosure controls for FAQs.

Pricing, the setup tutorial, and legal pages reuse the homepage navigation, footer, backdrop, and content measure. Their introductions and cards use the same type and colour tokens. Sign-in and sign-up share the light split layout below. Other account pages use the wordmark and backdrop with a 24px content card. Onboarding uses the same pine section treatment and quieter rounded panels for forms. CRM headers, actions, and status pills carry the public geometry into the workspace, with 16px panels and a smaller heading scale for data-heavy pages.

The homepage promo starts below the hero actions in a rounded 16:9 frame. As visitors scroll, the frame pins at the top of the viewport, expands to its edges, and scrolls away with the page. The media keeps its original aspect ratio so the supplied on-screen copy stays visible on narrow displays. A blurred sample of the video fills the surrounding space. The promo loops inline and starts muted when it comes into view. Play, pause, and sound controls sit below the image on phones.

The product walkthrough follows the platform examples in a 16:9 frame. Its Remotion scenes use a paper grid, large animated phrases, close views of the ad and dealership tools, and a dark pine beat for the SMS reminder. Lime text blocks mark actions and outcomes. The campaign results use large tabular figures and a visible sample-data label. Playback loops inline and silently once the player enters view. A play and pause button sits below the frame. A text walkthrough describes each step. With reduced motion, both videos start on their posters and play on request. The promo frame stays in the normal page flow.

The homepage feature grid is followed by a sample campaign results panel. Three tabular figures count up once on entry to the viewport. Reduced-motion users see the final values immediately, and assistive technology reads the final values throughout.

The homepage shows the assistant launcher on its own. On phones it sits at the bottom right to keep the walkthrough’s primary playback control accessible on the left.

## 2. Color

The existing palette is the source of truth. Keep literal values here and use semantic CSS aliases in components.

| Palette token | Value | Semantic aliases | Use |
|---|---|---|---|
| `--ink` | `#18211E` | `--color-text-primary` | Main text |
| `--ink-soft` | `#59635E` | `--color-text-muted` | Secondary text |
| `--paper` | `#F5F5F0` | `--color-canvas` | Page background |
| `--surface` | `#FFFFFF` | `--color-surface` | Panels and forms |
| `--line` | `#E5E8E0` | `--color-border` | Dividers and borders |
| `--pine` | `#24352F` | `--color-action-secondary`, `--color-info-text` | Primary brand surface and dark action |
| `--lime` | `#D7F26B` | `--color-action-primary` | Primary action and highlight |
| `--mint` | `#EAF2E9` | `--color-success-surface`, `--color-info-surface` | Success and soft information |
| `--amber` | `#F3E5C8` | `--color-warning-surface` | Warning surface |
| `--red` | `#A9453C` | `--color-error` | Error and destructive state |

Additional semantic text and focus aliases reuse values already present in the interface: `--color-focus: #87A735`, `--color-success-text: #526A48`, and `--color-warning-text: #826B49`. Logo artwork is served unchanged from the supplied transparent assets. Image sampling gives approximate representative artwork colors `#025535` green and `#C89525` gold; these values describe the shaded PNG artwork and do not replace CSS tokens. Use gold as an accent through the source artwork; do not add a new gold UI palette.

## 3. Typography and spacing

Use the **DM Sans** variable web font across weights 400–1000. Page titles and body text use sentence case. Reserve uppercase for selected compact metadata. Use tabular numerals for prices, totals, dates, and metrics.

Public display titles scale from 34px on narrow phones to 68px on desktop. Section headings range from 34px to 55px. Workspace titles range from 32px to 48px. Use tight tracking on display titles, 14–16px for body copy and controls, and 12–14px for compact metadata.

Spacing uses a 4px base. The shared `--page-gutter` is `clamp(1rem, 2vw, 4rem)`. Public sections use 64–112px between major blocks. CRM content uses 24–40px section spacing and 20–32px panel padding. Use 44px targets for public actions and touch controls, pill-shaped navigation and actions, and 16px corners for CRM panels.

Public content uses the same 1,200px measure across routes. The workspace header and content widen with the viewport. Gutters apply once at each shell boundary. Grids use fractional tracks and `minmax(0, 1fr)` where content must shrink. Dense tables scroll inside their panels.

## 4. Logo and motion

- `public/brand/mzansi-road-mark.png`: compact identity for application navigation and tight spaces. On dark surfaces, place the unmodified artwork on a small white tile for contrast.
- `public/brand/mzansi-motorstack-wordmark.png`: public headers and light authentication/onboarding areas with enough width. Keep its transparent background and original colors; do not apply filters or recolor it.
- Brand links use the accessible name `MzansiMotorStack home` or `MzansiMotorStack workspace`, according to the destination. The contained image has empty alt text.
- Control feedback uses 140ms. Surface transitions use about 220ms. Prefer opacity and transform for infrequent screen entry; color and border transitions communicate control feedback. Keep live data and frequently used actions steady. Use a static logo and gate hover movement to hover-capable fine pointers.
- Under `prefers-reduced-motion`, keep interface state and feedback while reducing movement. Do not rely on animation to communicate loading, validation, route, or completion.

## 5. Components and usage

### Sign-in and sign-up

The supplied reference informs a two-column layout within a 1,216px measure. Place the compact road mark, 38px page heading, and flat Clerk form on the left. On the right, use a 16px-corner panel with mint, amber, and pale blue behind road-inspired lines. Anchor dealership copy in a white panel at the bottom. At 780px and below, show the form in a single column with 24px side gutters on phones.

Use the paper canvas, white controls, ink text, and muted ink for secondary text. Pine marks primary actions, links, and visible keyboard focus. Inputs, submit actions, and connected social options have a minimum height of 44px. Place Clerk's available social options after the form. Clerk provides verification and recovery steps. Use the same page shell for loading and missing configuration.

### MotorStack Assistant overlay

The assistant is a local overlay informed by the supplied observations and a live inspection of [HubSpot's Customer Agent product page](https://www.hubspot.com/products/artificial-intelligence/ai-customer-service-agent) at 1366 × 900px. Its open inner panel visually measured about 416 × 530px within a larger chat iframe. The application leaves the Caeli-inspired page layout and DM Sans typography intact. The widget alone uses Lexend Deca with a sans-serif fallback, 14px body text and a 16px title. Its pine 72px header contains a 36px brand avatar, AI disclosure, new conversation, expansion and close controls. The white scrollable transcript uses pale paper assistant bubbles, pine user bubbles, compact outlined reply buttons and 16px padding. A rounded composer and brief accuracy notice stay below it. The closed 58px pine launcher sits 24px from the bottom left, with a dismissible welcome card above it once per session. Compact desktop geometry is 416 × 530px; expansion is 620 × 720px, both viewport constrained. At 600px and below, the open panel fills the dynamic viewport with safe-area spacing and modal keyboard behavior. The overlay uses existing pine, paper, line, surface, mint, amber and focus tokens; its shadow adds elevation only to the floating surface. New messages, loading, error, offline, review and request-received states stay in the widget. Motion is limited to launcher feedback and obeys reduced motion.

| Component/pattern | Use | States and accessibility |
|---|---|---|
| Public inset header | Brand lockup, public anchors, preview/login utilities and separate primary action | Rounded 57px desktop panel, responsive menu, focus-visible and keyboard access |
| Public page navigation | Product sections and pricing, with tutorial and legal links in the mobile menu and footer | Expanded state, close-on-navigation, current pricing state |
| Pricing plan and estimate | Compare the three managed marketing plans and adjust the media budget | Selected package, readable ZAR totals, setup and tax caveats, keyboard-accessible controls |
| Workspace header and navigation | Workspace identity, grouped available destinations, search and account actions | Current, hover, focus, mobile drawer; labelled nav, `aria-current`, keyboard operation |
| Brand lockup | Road mark in compact slots, full wordmark on light surfaces with room | Preserve source art; use meaningful link labels and sufficient contrast |
| Buttons and icon buttons | Primary, secondary, quiet, outline, and icon actions | Default, hover, pressed, focus-visible, disabled, loading; native button/link semantics and 40/44px targets |
| Page header and toolbar | Page title, context, primary action, search and local filters | Responsive wrap; labelled search and selected filter state |
| Form field | Text, search, select, choice, validation and save feedback | Default, focus, filled, invalid, disabled; visible label, described error, keyboard support |
| Metric group | Stock, enquiry, appointment and task summaries | Use tabular numerals; label values and avoid unsupported calculations |
| Dashboard panel and chart frame | Performance, activity and related record groups | Thin border, restrained radius, chart summary text and readable labels |
| Data list/table | Vehicle inventory, customer enquiries, tasks and related records | Aligned columns, local horizontal scrolling or responsive summaries, labelled status and actions |
| CSV import workflow | Manager-only file choice, column mapping, server preview, explicit commit and recent job history | Reuse panel, form field, button, table and semantic status tokens; keep source CSV local and send mapped rows for server validation; announce errors and show per-row reasons; stack mapping and choices on narrow screens |
| Status badge | Availability, preparation, reservation, lead and service states | Text always accompanies color; use semantic success, warning, error, or information roles |
| Vehicle thumbnail and avatar | Identify dealership records and assigned people | Decorative visuals use empty alt text; preserve a text label in the record |
| Activity timeline, alert, toast and empty state | Progress, feedback, errors, loading and absence of records | Announce status where appropriate; actionable recovery links stay keyboard-accessible |
| Menu, drawer and dialog | Account actions, mobile navigation, focused workflows | Button triggers, visible focus, correct expanded state, escape behavior, labelled dialog where implemented |

The React implementation has no component-library dependency. Existing shared JSX and CSS patterns are reused; the preview component gallery at `/demo/components` demonstrates action, field, status, vehicle, metric/chart, activity/checklist, feedback, disabled, empty, alert, loading, permission, menu, tooltip, native dialog, drawer, table, selection and pagination patterns using preview-only examples. The active repository implements public landing, pricing, tutorial and draft legal notice pages, authentication, onboarding, the workspace overview, stock, leads, tasks, and the demo gallery. Pricing draws from `src/lib/onboarding.ts`; legal pages must not imply approval or lift the production signup gate. Customer, deal, finance, service, reports, settings, and calendar routes do not currently exist; do not fabricate those modules or route destinations during visual styling.

The public pricing page includes three managed-marketing cards, a budget estimator, a performance-partnership panel, website add-on disclosure, fair-use notes, and native-details FAQs. It uses the public site surfaces and tabular ZAR prices. The application and billing functions share `marketingPlans` as the pricing source.

## 6. Responsive behavior and data boundaries

Workspace destinations stay reachable in the compact CRM navigation and collapse to an accessible mobile drawer. Dashboard performance and actionable records share a balanced desktop grid and stack on narrow screens. Dense inventory and enquiry records scroll locally instead of forcing whole-page horizontal overflow. Filters and common mobile actions provide comfortable touch targets. Public headers retain section links, pricing, draft legal notices, demo, sign-in and the actual workspace action; the mobile menu and footer also expose the tutorial.

`/demo/*` uses illustrative local fixtures and clearly identifies them as preview data. `/app` uses live setup status and truthful production empty states. Do not move demo fixtures to production or introduce records, calculations, branch selectors, or unsupported workflows that are not implemented. Customer, deal, finance, service, reporting, settings, and calendar features remain outside this implemented-screen design until those modules exist.

## 7. Known mapping and implementation notes

The CSS contains legacy component-specific shades beyond the core palette. Normalize them to semantic roles when their meaning is clear; retain an unresolved mapping as documented debt instead of silently changing its appearance or inventing a new status. Authentication providers may render their own fields and controls; style them through supported appearance APIs and surrounding application surfaces.

When changing this design system, update the component gallery and keep the product behavior, authentication, permissions, integrations, and data contracts intact.
