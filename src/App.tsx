import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, Building2, CalendarDays, CarFront, Check, ChevronDown, LockKeyhole, Menu, MessageSquareMore, ShieldCheck, UsersRound, X } from "lucide-react";
import * as Crm from "./brand/CrmIcons";
import {
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigationType,
  type LinkProps,
} from "react-router-dom";
import { submitEnquiry } from "./assistant/assistantApi";
const WorkspaceRecords = lazy(() => import("./workspace/WorkspaceRecords"));
const OnboardingWizard = lazy(() => import("./onboarding/OnboardingWizard").then(module => ({ default: module.OnboardingWizard })));
const ImportPage = lazy(() => import("./imports/ImportPage").then(module => ({ default: module.ImportPage })));
const ActivityChart = lazy(() => import("./demo/ActivityChart"));
import { appMode, hasApprovedLegalNotices, hasSupabaseConfig, isPreviewMode, supabase } from "./lib/config";
import { formatMoney, marketingPlans, performancePartnership, type MarketingPlanCode } from "./lib/onboarding";
import { AcceptInvitePage, AccountPage, AuthEntryPage, type AuthMode, ClerkLogoutButton, ClerkProtected, InviteStaffPage } from "./auth/ClerkAuth";
import { startPaystackCheckout } from "./lib/onboardingRepository";
import { startDestination } from "./auth/redirect";
import { useAuth } from "@clerk/react";
import { AssistantHost } from "./assistant/AssistantHost";
import { AdCarousel } from "./marketing/AdCarousel";
import { MarketingContent } from "./marketing/MarketingContent";
import { askingPrice, mileage, stockCount, stockDate, stockStatuses, vehicleById, vehicles } from "./demo/inventory";
import { initials, leads, tasks } from "./demo/activity";
import { previewWeek } from "./demo/weeklyActivity";
import { StockRow, VehiclePreview } from "./demo/VehiclePreview";
import { isDemoWorkspace } from "./demo/routes";
import { EnquiryDrawer, SampleTeam, useDemoSession, type DemoSession } from "./demo/Workspace";
import { Brand } from "./brand/Brand";

type Workspace = { name: string; email: string; branch: string };
const zarFormatter = new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", minimumFractionDigits: 2, maximumFractionDigits: 2 });

function Button({
  variant = "primary",
  className = "",
  ...props
}: {
  variant?: "primary" | "dark" | "light" | "quiet" | "outline";
  className?: string;
} & (LinkProps | (React.ButtonHTMLAttributes<HTMLButtonElement> & { to?: never }))) {
  const classes = `button button-${variant} ${className}`;
  if (props.to !== undefined) return <Link {...props} className={classes} />;
  return <button {...props} className={classes} />;
}

const publicSections = [
  { id: "car-ads", label: "Car ads" },
  { id: "crm", label: "CRM" },
  { id: "how-it-works", label: "How it works" },
];

function PublicHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);
  const [headerHidden, setHeaderHidden] = useState(false);
  const location = useLocation();
  const onHome = location.pathname === "/";
  useEffect(() => {
    let previousY = window.scrollY;
    const onScroll = () => {
      const nextY = window.scrollY;
      if (Math.abs(nextY - previousY) > 5 && !menuOpen) setHeaderHidden(nextY > previousY && nextY > 100);
      previousY = nextY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [menuOpen]);
  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    };
    const closeOutside = (event: Event) => {
      if (!header.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, [menuOpen]);
  return (
    <header ref={header} className={`site-header page-wrap ${headerHidden && !menuOpen ? "site-header-hidden" : ""}`} onFocusCapture={() => setHeaderHidden(false)}>
      <div className="site-header-panel">
        <Brand />
        <nav className="site-nav" aria-label="Main navigation">
          {publicSections.map(({ id, label }) => <a href={`${onHome ? "" : "/"}#${id}`} key={id}>{label}</a>)}
          <NavLink to="/pricing">Pricing</NavLink>
          <NavLink to="/contact">Contact</NavLink>
        </nav>
        <div className="header-utilities">
          <Link to="/demo">Try demo</Link>
          <Link to="/login">Sign in</Link>
        </div>
        <button ref={menuButton} className="public-menu-toggle icon-button" type="button" aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-controls="public-mobile-nav" aria-expanded={menuOpen} onClick={() => setMenuOpen(value => !value)}>
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      <Button to="/start" className="header-cta"><span className="header-cta-long">Start your workspace</span><span className="header-cta-short">Start</span><ArrowRight size={16} /></Button>
      <nav id="public-mobile-nav" className={`public-mobile-nav ${menuOpen ? "is-open" : ""}`} aria-label="Mobile navigation" hidden={!menuOpen}>
        {publicSections.map(({ id, label }) => <a href={`${onHome ? "" : "/"}#${id}`} key={id} onClick={() => setMenuOpen(false)}>{label}</a>)}
        <Link to="/pricing" onClick={() => setMenuOpen(false)}>Pricing</Link>
        <NavLink to="/contact" onClick={() => setMenuOpen(false)}>Contact</NavLink>
        <Link to="/demo" onClick={() => setMenuOpen(false)}>Try demo</Link>
        <Link to="/tutorial" onClick={() => setMenuOpen(false)}>Setup tutorial</Link>
        <Link to="/privacy" onClick={() => setMenuOpen(false)}>Privacy policy</Link>
        <Link to="/terms" onClick={() => setMenuOpen(false)}>Terms of service</Link>
        <Link to="/login" onClick={() => setMenuOpen(false)}>Sign in</Link>
      </nav>
    </header>
  );
}

function PublicPage({ title, description, label, contentClass, children }: {
  title: string;
  description: string;
  label?: string;
  contentClass: string;
  children: React.ReactNode;
}) {
  return (
    <div className="public-site">
      <PublicHeader />
      <main>
        <section className="public-page-intro" aria-labelledby="public-page-title">
          <div className="page-wrap">
            {label && <p className="brand-label">{label}</p>}
            <h1 id="public-page-title">{title}</h1>
            <p>{description}</p>
          </div>
        </section>
        <div className={`page-wrap public-page-content ${contentClass}`}>{children}</div>
      </main>
      <PublicFooter />
    </div>
  );
}

function Landing() {
  const { hash } = useLocation();

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  if (hash === "#contact") return <Navigate to="/contact" replace />;

  return (
    <div className="landing motor-landing public-site">
      <PublicHeader />
      <main>
        <MarketingContent />
        <AdCarousel />
      </main>
      <PublicFooter onHome />
    </div>
  );
}

function Pricing() {
  const [selectedPlan, setSelectedPlan] = useState<MarketingPlanCode>("growth");
  const [adBudget, setAdBudget] = useState<number>(marketingPlans.growth.adRecommended);
  const [website, setWebsite] = useState(true);
  const plan = marketingPlans[selectedPlan];
  const websiteFee = website || plan.websiteRequired ? plan.websiteSetup : 0;
  const monthlyTotal = plan.monthly + adBudget;
  const firstMonth = monthlyTotal + websiteFee;
  const threeMonth = monthlyTotal * plan.minimumMonths + websiteFee;

  return (
    <PublicPage
      title="Marketing that moves metal."
      label="Plans for growing dealerships"
      description="AI-powered content, paid social and CRM follow-up for South African dealerships. Your marketing fee and advertising budget stay clearly separate."
      contentClass="pricing-main"
    >
        <div className="pricing-grid">
          {(Object.entries(marketingPlans) as [MarketingPlanCode, (typeof marketingPlans)[MarketingPlanCode]][]).map(([code, plan]) => (
            <article className={`pricing-card ${code === "growth" ? "pricing-card-featured" : ""}`} key={code}>
              <div className="pricing-card-top">
                <h2>{plan.name}</h2>
                {code === "growth" && <span className="pricing-badge">Most popular</span>}
              </div>
              <p className="pricing-card-description">{plan.description}</p>
              <div className="pricing-amount"><strong>{formatMoney(plan.monthly)}</strong><span>/month</span></div>
              <p className="pricing-billing-note">Management fee · {plan.minimumMonths}-month minimum</p>
              <a href="#calculator" className={`button ${code === "growth" ? "button-primary" : "button-outline"}`} onClick={() => { setSelectedPlan(code); setAdBudget(plan.adRecommended); setWebsite(!plan.websiteRequired); }}>{plan.cta} <ArrowRight size={16} /></a>
              <div className="pricing-features">
                {plan.features.map(feature => <span key={feature}><Check size={16} /> {feature}</span>)}
              </div>
            </article>
          ))}
        </div>
        <section className="pricing-detail pricing-calculator" id="calculator" aria-labelledby="calculator-title">
          <div><span className="panel-kicker">ESTIMATE YOUR MONTH</span><h2 id="calculator-title">Build your estimate.</h2><p>Your subscription pays for our content, campaign management, CRM and marketing services. Advertising is paid separately by you directly to Meta.</p>
            <label className="calculator-field">Package<select value={selectedPlan} onChange={e => { const next = e.target.value as MarketingPlanCode; setSelectedPlan(next); setAdBudget(marketingPlans[next].adRecommended); setWebsite(!marketingPlans[next].websiteRequired); }}>{Object.entries(marketingPlans).map(([code, item]) => <option key={code} value={code}>{item.name} · {formatMoney(item.monthly)}/month</option>)}</select></label>
            <label className="calculator-field">Monthly advertising budget<input type="range" min={plan.adMin} max={plan.adMax} step={selectedPlan === "starter" ? 10000 : 50000} value={adBudget} onChange={e => setAdBudget(Number(e.target.value))} /><span className="range-value">{formatMoney(adBudget)} <small>paid to Meta</small></span></label>
            <label className={`calculator-check ${plan.websiteRequired ? "locked" : ""}`}><input type="checkbox" checked={website || plan.websiteRequired} disabled={plan.websiteRequired} onChange={e => setWebsite(e.target.checked)} /> Website setup {plan.websiteRequired ? "(required)" : "(optional)"} · {formatMoney(plan.websiteSetup)} once-off</label>
          </div>
          <div className="calculator-summary"><div><span>Marketing subscription</span><strong>{formatMoney(plan.monthly)}<small>/month</small></strong></div><div><span>Advertising budget</span><strong>{formatMoney(adBudget)}<small>/month to Meta</small></strong></div><div className="summary-total"><span>Estimated first month</span><strong>{formatMoney(firstMonth)}</strong></div><div className="summary-total"><span>Estimated three-month commitment</span><strong>{formatMoney(threeMonth)}</strong></div><p>Estimates in ZAR. VAT, messaging usage and other usage-based charges may apply. Advertising spend is never revenue earned by mzansiMotorStack.</p></div>
        </section>
        <section className="pricing-detail partnership" aria-labelledby="partnership-title"><div><span className="panel-kicker">CUSTOM PARTNERSHIP</span><h2 id="partnership-title">Performance Partnership.</h2><p>For dealerships that want part of the management fee tied to verified outcomes. Subject to approval and a signed agreement.</p><Button variant="dark" to="/contact">Request a Performance Partnership <ArrowRight size={16} /></Button></div><ul><li><span>Management fee</span><strong>{formatMoney(performancePartnership.monthly)}/month</strong></li><li><span>Verified vehicle sale commission</span><strong>{formatMoney(performancePartnership.commissionPerSale)} per sale</strong></li><li><span>Included</span><strong>2 videos · 1 Meta campaign · CRM follow-up</strong></li><li><span>Agreement</span><strong>{performancePartnership.minimumMonths}-month minimum</strong></li></ul></section>
        <section className="pricing-detail website-services" aria-labelledby="website-title"><div><span className="panel-kicker">WEBSITE SERVICES</span><h2 id="website-title">A better digital forecourt.</h2><p>Starter and Growth can add a dealership website. Premium includes required setup. Ongoing hosting and maintenance are quoted separately from development.</p></div><ul>{["Vehicle inventory listings", "Enquiry forms and WhatsApp integration", "Lead capture connected to CRM", "Analytics and mobile-responsive design"].map(item => <li key={item}><span><Check size={16} /> {item}</span></li>)}</ul></section>
        <section className="pricing-detail pricing-notes" aria-labelledby="notes-title"><div><span className="panel-kicker">FAIR USE</span><h2 id="notes-title">Clear scope, honest expectations.</h2></div><ul><li>Additional AI videos and extra revisions can be purchased separately.</li><li>High-volume SMS, WhatsApp and email messaging may carry usage charges.</li><li>Packages have limited deliverables and campaign-management scope; there are no unlimited generations or revisions.</li><li>No package guarantees a number of leads or sales. Commissions apply only to verified qualifying sales under the signed agreement.</li></ul></section>
        <section className="pricing-faq" aria-labelledby="faq-title"><span className="panel-kicker">QUESTIONS, ANSWERED</span><h2 id="faq-title">Pricing without the fine print fog.</h2>{["Is advertising included in the monthly subscription?", "How much should I spend on Facebook and Instagram ads?", "Do I need a website?", "What happens after the three-month agreement?", "Who owns the advertising accounts?", "Can I purchase extra videos?", "Is the CRM included and how are leads tracked?", "Can I pay based on vehicle sales?", "Are sales guaranteed and what happens if I cancel?"].map((question, i) => <details key={question}><summary>{question}<ChevronDown size={16} /></summary><p>{["No. Your budget is paid separately to Meta and is never treated as our revenue.", `Starter begins at ${formatMoney(marketingPlans.starter.adMin)}. Growth is typically R3,000–R7,500 and Premium R7,500–R20,000+. We’ll tune this to your stock and goals.`, "Only Premium requires it. Starter and Growth can add one with inventory, enquiry, WhatsApp, CRM and analytics features.", "The service continues month-to-month after the minimum term unless you cancel under the agreement.", "You do. We manage campaigns with your permission; the accounts and data remain yours.", "Yes, subject to availability and a separate quote.", "CRM is included in all three plans, with lead tracking and increasing levels of automation.", "Yes. Apply for the Performance Partnership; it is custom and approval-based.", "No leads or sales are guaranteed. Cancellation follows the notice terms in your signed agreement."][i]}</p></details>)}</section>
        <p className="pricing-disclaimer">All prices are estimates in ZAR. Final quotes confirm VAT treatment, usage allowances, scope and applicable terms. Existing CRM-only plans remain available during onboarding.</p>
    </PublicPage>
  );
}

function ContactPage() {
  const live = hasSupabaseConfig && hasApprovedLegalNotices;
  const [notice, setNotice] = useState("");
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState(false);
  const requestId = useRef<string | null>(null);
  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    if (!live) {
      setNotice("All required fields are complete. No message was sent or saved.");
      return;
    }
    const form = event.currentTarget;
    const data = new FormData(form);
    const field = (key: string) => String(data.get(key) ?? "").trim();
    setSending(true);
    setNotice("");
    setFailure(false);
    try {
      requestId.current ??= crypto.randomUUID();
      await submitEnquiry({
        requestId: requestId.current, kind: "other", name: field("name"), email: field("email"),
        phone: field("phone"), dealership: field("company"), summary: field("message"),
      });
      form.reset();
      requestId.current = null;
      setNotice("Enquiry received. Your details have been saved for review.");
    } catch {
      setFailure(true);
      setNotice("We couldn't confirm your enquiry. Check the details and try again later.");
    } finally {
      setSending(false);
    }
  }
  return (
    <div className="public-site">
      <PublicHeader />
      <main className="contact-section">
        <div className="page-wrap contact-wrap">
          <div className="contact-copy">
            <h1>Contact us</h1>
            <p>
              Have a question about car ads, managing leads or setting up your
              dealership’s workspace?
            </p>
            <div className="contact-side-note" id="contact-preview">
              <ShieldCheck size={18} aria-hidden="true" /> {live
                ? <span>We save this enquiry for review with a 90-day expiry. See our <Link to="/privacy">privacy notice</Link>. Please leave out sensitive information.</span>
                : "This preview checks your details without sending or saving them."}
            </div>
          </div>
          <form
            className="contact-form"
            aria-label="Contact form"
            aria-describedby="contact-preview"
            onChange={() => { requestId.current = null; setNotice(""); }}
            onSubmit={send}
            aria-busy={sending}
          >
            <label className="field">
              <span>Your name</span>
              <input
                required
                name="name"
                disabled={sending} minLength={2} maxLength={120}
                autoComplete="name"
                placeholder="Name and surname"
              />
            </label>
            <label className="field">
              <span>Work email</span>
              <input
                required
                name="email"
                disabled={sending} minLength={3} maxLength={254}
                type="email"
                autoComplete="email"
                placeholder="you@yourdealership.co.za"
              />
            </label>
            <label className="field">
              <span>Phone number (optional)</span>
              <input
                name="phone"
                disabled={sending} minLength={0} maxLength={40}
                type="tel"
                autoComplete="tel"
                placeholder="e.g. 082 123 4567"
                pattern="\+?(?:[\s\(\)\-\.]*[0-9]){7,15}"
                title="Enter 7 to 15 digits, with an optional country code, spaces, brackets or hyphens."
              />
            </label>
            <label className="field">
              <span>Dealership</span>
              <input
                required
                name="company"
                disabled={sending} minLength={2} maxLength={120}
                autoComplete="organization"
                placeholder="Your company name"
              />
            </label>
            <label className="field">
              <span>What would you like help with?</span>
              <textarea
                required
                name="message"
                disabled={sending} minLength={5} maxLength={2000}
                rows={3}
                placeholder="A little about your team and how you work…"
              />
            </label>
            {notice && <p className="inline-notice" role={failure ? "alert" : "status"}>{notice}</p>}
            <Button className="form-submit" type="submit" disabled={sending}>
              {sending ? "Submitting…" : live ? "Submit enquiry" : "Preview contact form"} <ArrowRight size={16} />
            </Button>
          </form>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

function Tutorial() {
  return (
    <PublicPage
      title="Get to know your workspace preview."
      description="Explore the demo and see what needs to be configured before using a workspace for your dealership."
      contentClass="tutorial-main"
    >
        <div className="tutorial-banner">
          <ShieldCheck size={17} />
          <span>
            <b>Frontend preview only</b>
            <small>
              Nothing you enter here creates an account, saves business data, or
              sends a message.
            </small>
          </span>
        </div>
        <div className="tutorial-grid">
          <aside className="tutorial-contents">
            <span>IN THIS GUIDE</span>
            <a href="#local">Run it locally</a>
            <a href="#explore">Explore the demo</a>
            <a href="#workspace">Start a workspace</a>
            <a href="#later">Before going live</a>
          </aside>
          <div className="tutorial-steps">
            <article className="tutorial-step" id="local">
              <span className="tutorial-number">01</span>
              <div>
                <h2>Run the frontend locally</h2>
                <p>
                  Install a supported Node.js release and npm, open the project
                  folder in PowerShell, then start the Vite development server.
                </p>
                <pre>
                  <code>
                    npm install
                    <br />
                    npm run dev
                  </code>
                </pre>
                <p>
                  Open the local address printed in the terminal. To create a
                  production build, run{" "}
                  <code className="inline-code">npm run build</code>.
                </p>
              </div>
            </article>
            <article className="tutorial-step" id="explore">
              <span className="tutorial-number">02</span>
              <div>
                <h2>Explore a sample dealership</h2>
                <p>
                  Explore real car models and photos with sample prices, buyers and tasks. Move
                  through Overview, Stock, Leads and My day from the left
                  navigation.
                </p>
                <Button to="/demo" variant="outline">
                  Open the demo <ArrowRight size={15} />
                </Button>
              </div>
            </article>
            <article className="tutorial-step" id="workspace">
              <span className="tutorial-number">03</span>
              <div>
                <h2>Set up a company preview</h2>
                <p>
                  Enter a company name, work email and password, then add a
                  branch and choose a team size. The next screen uses those
                  details in a local workspace preview.
                </p>
                <p>
                  Your details stay in the current browser session only.
                  Refreshing or closing the page clears this preview.
                </p>
                <Button to="/start">
                  Start company setup <ArrowRight size={15} />
                </Button>
              </div>
            </article>
            <article className="tutorial-step" id="later">
              <span className="tutorial-number">04</span>
              <div>
                <h2>What’s needed before real use</h2>
                <p>
                  Real sign-in, password recovery, invitations, branch
                  permissions and saved records need a configured backend. They
                  are not active in this preview. Production setup also needs
                  reviewed access policies, migrations, backups and deployment
                  checks.
                </p>
                <Button to="/privacy" variant="quiet">
                  Read the data notice <ArrowRight size={15} />
                </Button>
              </div>
            </article>
          </div>
        </div>
        <div className="tutorial-bottom">
          <span>Want to see what the interface looks like first?</span>
          <Button to="/demo" variant="dark">
            Explore the sample workspace <ArrowRight size={15} />
          </Button>
        </div>
    </PublicPage>
  );
}

function PrivacyNotice() {
  return (
    <PublicPage
      title="Privacy policy"
      label="Draft notice · Pending approval"
      description="Here is how the demo and planned production service handle information. This draft needs operator details, retention periods and legal review before production signup can open."
      contentClass="privacy-main"
    >
        <div className="privacy-cards">
          <article>
            <span className="privacy-icon">
              <UsersRound size={18} />
            </span>
            <h2>Public demo</h2>
            <p>
              The sample workspace uses fictional records. Demo onboarding keeps progress in the browser session.
              A preview contact form only checks your entries. The live form stores your name, work email,
              optional phone, dealership and message for operator review with a 90-day expiry. It does not subscribe you to marketing.
            </p>
          </article>
          <article>
            <span className="privacy-icon">
              <LockKeyhole size={18} />
            </span>
            <h2>Account and workspace data</h2>
            <p>
              When production services are configured, Clerk handles account
              identity. Supabase stores dealership setup details, memberships
              and operational records for the selected workspace.
            </p>
          </article>
          <article>
            <span className="privacy-icon">
              <Building2 size={18} />
            </span>
            <h2>Billing details</h2>
            <p>
              Paystack is the selected payment provider for checkout when live
              billing is enabled. The app stores billing status and references;
              payment card entry takes place with the provider.
            </p>
          </article>
        </div>
        <section className="legal-sections" aria-label="Privacy details">
          <article><h2>Why information is used</h2><p>Account and dealership details are used to set up access, manage the selected workspace, record service requests and support billing. Vehicle, lead and task records are used for the dealership workflows chosen by its team. Marketing email is a separate opt-in during onboarding.</p></article>
          <article><h2>Assistant conversations</h2><p>When connected, the assistant sends your recent messages, approved product information and limited saved setup choices to OpenRouter and its selected model provider to answer your question. Anonymous chat stays in this browser session. Signed-in chat expires after 30 days; reviewed contact requests expire after 90 days. Expired records are removed by the assistant server when it receives requests. Please do not enter passwords, verification codes, banking details or identity documents in chat.</p></article>
          <article><h2>Your choices and requests</h2><p>Account details can be reviewed in the account area when sign-in is configured. Requests to access, correct or delete personal information, and objections to processing, need a published operator contact before launch. South Africa’s <a href="https://inforegulator.org.za/" target="_blank" rel="noreferrer">Information Regulator</a> explains the rights available under POPIA.</p></article>
          <article><h2>Before this notice is final</h2><p>The responsible operator’s legal name and contact details, exact provider locations, retention periods, security and deletion procedures, and any analytics or marketing services must be confirmed and published. No production consent version should be marked approved until that review is complete.</p></article>
        </section>
        <div className="privacy-next">
          <h2>Explore the other public pages</h2>
          <p>
            Compare the subscription plans and read the draft service scope
            before starting a workspace.
          </p>
          <div className="legal-links"><Button to="/pricing" variant="outline">View pricing <ArrowRight size={15} /></Button><Button to="/terms" variant="outline">Read terms <ArrowRight size={15} /></Button></div>
        </div>
    </PublicPage>
  );
}

function TermsNotice() {
  return (
    <PublicPage
      title="Terms of service"
      label="Draft terms · Pending approval"
      description="This is the proposed service scope for review, not a final agreement. Production signup remains paused until approved terms are published."
      contentClass="privacy-main"
    >
        <section className="legal-sections" aria-label="Service terms details">
          <article><h2>Plans and locations</h2><p>Each subscription covers one dealership location and the features listed for the selected plan. User limits and included website, social and support services vary by plan. The selected billing interval and amount are shown in the quote before checkout.</p></article>
          <article><h2>Setup and extra work</h2><p>Guided self-service and assisted setup have different fees and scopes. Imports are limited to supported formats and the accepted record count. Complex cleanup, paper transcription, custom integrations, travel, domains, advertising and paid usage need a separate reviewed quote unless expressly included.</p></article>
          <article><h2>Approval and payment</h2><p>Website drafts and social content require dealership approval before publication. Staff approve AI-assisted replies before sending. A subscription becomes active only after the configured payment provider verifies payment. Final VAT treatment and usage allowances must be shown before checkout.</p></article>
          <article><h2>Final agreement required</h2><p>Cancellation, renewals, refunds, support commitments, operator identity, dispute process and other binding terms still need approval. These draft terms cannot be used as the production service agreement.</p></article>
        </section>
        <div className="privacy-next">
          <h2>Review the plans and data notice</h2>
          <p>
            The public pricing page uses the same plan values as onboarding.
            The privacy page describes the information the app may process.
          </p>
          <div className="legal-links"><Button to="/pricing" variant="outline">View pricing <ArrowRight size={15} /></Button><Button to="/privacy" variant="outline">Read privacy policy <ArrowRight size={15} /></Button></div>
        </div>
    </PublicPage>
  );
}

function PublicAuth({ mode }: { mode: AuthMode }) {
  if (isPreviewMode) return <Navigate to={mode === "signup" ? "/onboarding" : "/demo"} replace />;
  if (mode === "signup" && appMode === "production" && !hasApprovedLegalNotices) {
    return <OnboardingWizard />;
  }
  return (
    <div className="public-site public-auth">
      <AuthEntryPage mode={mode} />
      <PublicFooter authMode={mode} />
    </div>
  );
}

function PublicFooter({ onHome = false, authMode }: { onHome?: boolean; authMode?: AuthMode }) {
  const home = onHome ? "" : "/";
  return (
    <footer className="site-footer">
      <div className="marketing-wrap">
        <div className="footer-grid">
          <div className="footer-intro">
            <Brand compact>MzansiMotorStack</Brand>
            <p>Car ads and sales tools for South African dealerships.</p>
          </div>
          <nav aria-labelledby="footer-product">
            <h2 id="footer-product">Product</h2>
            {publicSections.map(({ id, label }) => <a key={id} href={`${home}#${id}`}>{label}</a>)}
            <Link to="/pricing">Pricing</Link>
          </nav>
          <nav aria-labelledby="footer-workspace">
            <h2 id="footer-workspace">Workspace</h2>
            <Link to="/demo">Try demo <span className="footer-badge">Free</span></Link>
            {authMode !== "signup" && <Link to="/start">Get started</Link>}
            {authMode !== "login" && <Link to="/login">Sign in</Link>}
            <Link to="/tutorial">Setup tutorial</Link>
          </nav>
          <nav aria-labelledby="footer-support">
            <h2 id="footer-support">Support</h2>
            <a href={`${home}#faq`}>FAQs</a>
            <Link to="/contact">Contact</Link>
            <Link to="/privacy">Privacy policy</Link>
            <Link to="/terms">Terms of service</Link>
          </nav>
        </div>
        <div className="footer-bottom">
          <nav aria-label="Explore the demo">
            <Link to="/demo/stock" aria-label="Stock demo" title="Stock demo"><CarFront size={16} /></Link>
            <Link to="/demo/leads" aria-label="Leads demo" title="Leads demo"><MessageSquareMore size={16} /></Link>
            <Link to="/demo/tasks" aria-label="Tasks demo" title="Tasks demo"><CalendarDays size={16} /></Link>
          </nav>
          <span className="footer-region">South Africa</span>
          <small>© {new Date().getFullYear()} MzansiMotorStack</small>
        </div>
      </div>
    </footer>
  );
}

const navItems = [
  { to: "/app", label: "Overview", icon: Crm.Dashboard, end: true },
  { to: "/app/stock", label: "Stock", icon: Crm.DirectionsCar },
  { to: "/app/leads", label: "Leads", icon: Crm.Group },
  { to: "/app/tasks", label: "My day", icon: Crm.CalendarToday },
  { to: "/app/imports", label: "Imports", icon: Crm.TableView },
];

type OnboardingRequestSummary = {
  id: string;
  onboarding_user_id: string;
  canResume: boolean;
  plan_code: string;
  billing_interval: string;
  status: string;
  payment_status: string;
  subscription_amount_minor: number;
  due_today_minor: number;
  setup_fee_minor: number;
  setup_installments: number;
  setup_schedule_minor: number[];
  tax_status: string;
};

function DemoWorkspace() {
  const { pathname } = useLocation();
  const demo = useDemoSession(pathname);
  const path = pathname.toLowerCase().replace(/\/+$/, "");
  if (path === "/demo/team") return <SampleTeam demo={demo} />;
  if (![...navItems.map(item => item.to.replace("/app", "/demo")), "/demo/components", "/demo/status"].includes(path)) {
    return <Navigate replace to="/demo" />;
  }
  return <>
    <AppShell demo={demo} />
    <EnquiryDrawer demo={demo} />
    <div className="assistant-host">
      <button disabled className="assistant-launcher" aria-label="Assistant offline in demo" title="Assistant offline in demo"><Crm.Chat size={24} /></button>
    </div>
  </>;
}

function AppShell({ demo, identityKey = "" }: { demo?: DemoSession; identityKey?: string }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const openMenu = useRef<HTMLButtonElement>(null);
  const closeMenu = useRef<HTMLButtonElement>(null);
  const [toast, setToast] = useState("");
  const [accountMenu, setAccountMenu] = useState(false);
  const [search, setSearch] = useState("");
  const [liveWorkspace, setLiveWorkspace] = useState<(Workspace & { id: string; active: boolean }) | null>(null);
  const [requestSummary, setRequestSummary] = useState<OnboardingRequestSummary | null>(null);
  const [serviceRequests, setServiceRequests] = useState<{ service_code: string; status: string }[]>([]);
  const [appointmentStatus, setAppointmentStatus] = useState<string | null>(null);
  const [profileName, setProfileName] = useState("");
  const [liveLoading, setLiveLoading] = useState(!demo);
  const [workspaceError, setWorkspaceError] = useState(false);
  const location = useLocation();
  const isPreview = Boolean(demo);
  const normalizedPath = location.pathname.toLowerCase().replace(/^\/demo\b/, "/app").replace(/\/+$/, "");
  const activeWorkspace = isPreview ? { name: "Mzansi Motors", branch: "Johannesburg, Gauteng", email: "" } : liveWorkspace;
  const teamPath = isPreview ? "/demo/team" : "/app/team";
  const destinations = navItems.map(item => ({ ...item, to: isPreview ? item.to.replace("/app", "/demo") : item.to }));
  const canSearch = (isPreview || liveWorkspace?.active === true) && ["/app/stock", "/app/leads", "/app/tasks"].includes(normalizedPath);
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!canSearch || menuOpen) return;
    function focusSearch(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k" && !document.querySelector("dialog[open]")) {
        event.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    }
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, [canSearch, menuOpen]);

  useEffect(() => {
    setSearch("");
    setMenuOpen(false);
  }, [normalizedPath]);

  useEffect(() => {
    if (!menuOpen) {
      setAccountMenu(false);
      return;
    }
    closeMenu.current?.focus();
    const trigger = openMenu.current;
    const desktop = window.matchMedia("(min-width: 761px)");
    const resetMenu = () => setMenuOpen(false);
    desktop.addEventListener("change", resetMenu);
    return () => {
      desktop.removeEventListener("change", resetMenu);
      trigger?.focus({ preventScroll: true });
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen && !accountMenu) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setAccountMenu(false);
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen, accountMenu]);

  useEffect(() => {
    if (isPreview || appMode !== "production" || !supabase) return;
    let active = true;
    setLiveWorkspace(null);
    setProfileName("");
    setRequestSummary(null);
    setServiceRequests([]);
    setAppointmentStatus(null);
    setWorkspaceError(false);
    setLiveLoading(true);
    void (async () => {
      try {
        const [organizationResult, profileResult] = await Promise.all([
          supabase.from("organizations").select("id, name, city, province, onboarding_status").order("created_at", { ascending: true }).order("id").limit(1).maybeSingle(),
          supabase.from("profiles").select("id,full_name").maybeSingle(),
        ]);
        if (!active) return;
        if (organizationResult.error) throw organizationResult.error;
        if (profileResult.data) setProfileName(profileResult.data.full_name);
        if (!organizationResult.data) {
          setLiveWorkspace(null);
          return;
        }
        const organization = organizationResult.data;
        setLiveWorkspace({ id: organization.id, active: organization.onboarding_status === "active", name: organization.name, email: "", branch: `${organization.city}, ${organization.province}` });
        const [requestResult, servicesResult, appointmentResult] = await Promise.all([
          supabase.from("onboarding_requests").select("id,onboarding_user_id,plan_code,billing_interval,status,payment_status,subscription_amount_minor,due_today_minor,setup_fee_minor,setup_installments,setup_schedule_minor,tax_status").eq("organization_id", organization.id).maybeSingle(),
          supabase.from("service_requests").select("service_code,status").eq("organization_id", organization.id),
          supabase.from("appointment_requests").select("status").eq("organization_id", organization.id).maybeSingle(),
        ]);
        if (!active) return;
        if (requestResult.data) setRequestSummary({ ...requestResult.data, canResume: requestResult.data.onboarding_user_id === profileResult.data?.id });
        if (servicesResult.data) setServiceRequests(servicesResult.data);
        if (appointmentResult.data) setAppointmentStatus(appointmentResult.data.status);
      } catch {
        if (active) setWorkspaceError(true);
        if (active) setToast("We couldn’t load this workspace. Check your connection and try again.");
      } finally {
        if (active) setLiveLoading(false);
      }
    })();
    return () => { active = false; };
  }, [isPreview, identityKey]);

  const titleMap: Record<string, { title: string; sub: string }> = {
    "/app": {
      title: "Good morning, Alex",
      sub: "Here’s what’s happening with your dealership today.",
    },
    "/app/stock": {
      title: "Your stock",
      sub: isPreview ? "Select a vehicle to view its photo and details." : "A clear view of the vehicles in your workspace.",
    },
    "/app/leads": {
      title: "Customer enquiries",
      sub: isPreview ? "Select a buyer to review their enquiry and next step." : "Keep conversations moving, one next step at a time.",
    },
    "/app/tasks": {
      title: "Your day",
      sub: "The work you have lined up for today.",
    },
    "/app/imports": {
      title: "Import records",
      sub: isPreview ? "Try column mapping and duplicate review with sample records." : "Move your dealership data into the workspace with a reviewed CSV import.",
    },
    "/app/status": { title: "Workspace status", sub: "Sample dealership setup and activation steps." },
    "/app/components": {
      title: "Component gallery",
      sub: "Reusable controls and states used across the workspace.",
    },
  };
  const page = isPreview
    ? titleMap[normalizedPath] ?? titleMap["/app"]
    : normalizedPath === "/app"
      ? { title: activeWorkspace ? `Welcome to ${activeWorkspace.name}` : "Your dealership workspace", sub: "Your setup request and first steps are kept together here." }
      : titleMap[normalizedPath] ?? titleMap["/app"];
  return (
    <div className="app-shell">
      <div className="workspace-header">
      <aside id="workspace-navigation" className={`app-sidebar ${menuOpen ? "sidebar-open" : ""}`}>
      <div className="sidebar-head">
          <Brand className="brand-light" />
          <button
            ref={closeMenu}
            className="sidebar-close icon-button"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            <Crm.Close size={20} />
          </button>
        </div>
        <div className="company-switcher">
          <span className="company-avatar">
            {isPreview ? "MM" : (activeWorkspace?.name ?? "–").slice(0, 2).toUpperCase()}
          </span>
          <span className="company-info">
            <b>{activeWorkspace?.name || "Dealership"}</b>
            <small>{activeWorkspace?.branch || "Company workspace"}</small>
          </span>
          <Crm.ExpandMore size={18} />
        </div>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="app-nav" aria-label="Workspace navigation">
          {destinations.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={"end" in item ? item.end : false}
              className={({ isActive }) =>
                `app-nav-link ${isActive ? "active" : ""}`
              }
              onClick={() => setMenuOpen(false)}
            >
              {({ isActive }) => <>
                <item.icon filled={isActive} />
                <span>{item.label}</span>
                {isPreview && item.label === "Leads" && <i className="nav-count">{leads.filter(lead => lead.status === "Follow up").length}</i>}
              </>}
            </NavLink>
          ))}
        </nav>
        <Link className="mobile-invite" to={teamPath}>Invite staff <Crm.ArrowForward size={18} /></Link>
        <div className="sidebar-spacer" />
        {isPreview ? <Link className="sidebar-help" to="/demo/components" onClick={() => setMenuOpen(false)}>
          <span className="help-icon"><Crm.Help size={20} /></span>
          <div><b>Component gallery</b><small>Explore the design system.</small></div>
          <Crm.NorthEast size={16} />
        </Link> : <div className="sidebar-help">
          <span className="help-icon"><Crm.Help size={20} /></span>
          <div><b>New here?</b><small>Build your workspace as you go.</small></div>
          <Crm.NorthEast size={16} />
        </div>}
        <div className="profile-row">
            <span className="profile-avatar">{profileName ? profileName.split(/\s+/).map(part => part[0]).slice(0, 2).join("").toUpperCase() : isPreview ? "AM" : "–"}</span>
          <span className="profile-info">
              <b>{profileName || (isPreview ? "Alex Morgan" : "Dealership member")}</b>
              <small>{isPreview ? "Workspace owner · Preview" : "Signed-in member"}</small>
          </span>
            <button className="icon-button account-menu-button" aria-label="Account options" aria-expanded={accountMenu} onClick={() => setAccountMenu(value => !value)}><Crm.MoreHoriz size={20} /></button>
            {accountMenu && <div className="account-popover">{isPreview ? <Link to={teamPath}>Team access</Link> : <><Link to="/account">Account settings</Link><ClerkLogoutButton /></>}</div>}
        </div>
      </aside>
      <Link className="workspace-header-cta button button-primary" to={teamPath}>
        Invite staff <Crm.ArrowForward size={18} />
      </Link>
      </div>
      {menuOpen && (
        <button
          aria-label="Close navigation"
          className="sidebar-backdrop"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <main className="app-main" inert={menuOpen}>
        <header className={`app-topbar${canSearch ? " with-search" : ""}`}>
          <button
            ref={openMenu}
            className="mobile-menu icon-button"
            onClick={() => setMenuOpen(true)}
            onKeyDown={event => { if (event.key === "Escape") setMenuOpen(false); }}
            aria-label="Open menu"
            aria-controls="workspace-navigation"
            aria-expanded={menuOpen}
          >
            <Crm.Menu size={22} />
          </button>
          <Brand className="mobile-workspace-brand" />
          <div className="breadcrumbs">
            <span>Workspace</span>
            <span>/</span>
            <b>{page.title.replace("Good morning, Alex", "Overview")}</b>
          </div>
          <div className="topbar-actions">
            {canSearch && <div className="searchbox">
              <Crm.Search size={18} />
              <input
                type="search"
                ref={searchRef}
                aria-keyshortcuts={canSearch ? "Control+k Meta+k" : undefined}
                aria-label="Search this workspace view"
                placeholder="Search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <kbd>
                <Crm.KeyboardCommandKey size={12} /> K
              </kbd>
            </div>}
            <button
              className="icon-button notification-button"
              disabled={isPreview}
              title={isPreview ? "Notifications are offline in the demo" : undefined}
              aria-label="Notifications"
            >
              <Crm.Notifications size={20} />
              {!isPreview && <i />}
            </button>
            <span className="topbar-avatar">AM</span>
          </div>
        </header>
        <div className="app-content">
          {isPreview ? <div className="preview-banner">
            <span className="preview-label"><i /> PREVIEW WORKSPACE</span>
            <span>Sample data · Refresh to reset</span>
            {normalizedPath === "/app/status"
              ? <Link to="/demo">Overview <Crm.ArrowForward size={16} /></Link>
              : <Link to="/demo/status">Workspace status <Crm.ArrowForward size={16} /></Link>}
          </div> : <div className="workspace-state-banner"><span><i /> PRIVATE COMPANY WORKSPACE</span><b>{requestSummary ? requestSummary.status.replaceAll("_", " ") : "Subscription not active"}</b></div>}
          {toast && (
            <div className="preview-toast" role="status">
              {toast}
              <button onClick={() => setToast("")} aria-label="Dismiss">
                <Crm.Close size={16} />
              </button>
            </div>
          )}
          <div className="app-view-transition" key={normalizedPath}>
          <div className="app-heading">
            <div>
              <span className="dashboard-date">
                {isPreview ? `${new Intl.DateTimeFormat("en-ZA", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date()).toUpperCase()} | JOHANNESBURG` : activeWorkspace?.branch || "SOUTH AFRICA"}
              </span>
              <h1>{page.title}</h1>
              <p>{page.sub}</p>
            </div>
            {isPreview && ["/app", "/app/stock", "/app/leads"].includes(normalizedPath) &&
              <Button className="app-add-button" to="/demo/imports"><Crm.TableView size={18} /> Import records</Button>}
          </div>
          {normalizedPath === "/app/imports" ? <ImportPage sample={isPreview} />
            : demo ? (
              normalizedPath === "/app" ? <Overview demo={demo} />
              : normalizedPath === "/app/stock" ? <StockPage search={search} />
              : normalizedPath === "/app/leads" ? <LeadsPage search={search} demo={demo} />
              : normalizedPath === "/app/components" ? <ComponentGallery />
              : normalizedPath === "/app/status" ? <ProductionWorkspaceHome workspace={activeWorkspace} request={null} services={[]} appointmentStatus={null} loading={false} preview />
              : <TasksPage search={search} demo={demo} />
            ) : normalizedPath === "/app" ? <ProductionWorkspaceHome workspace={activeWorkspace} request={requestSummary} services={serviceRequests} appointmentStatus={appointmentStatus} loading={liveLoading} />
              : liveLoading ? <p role="status">Loading workspace…</p>
              : workspaceError ? <p role="alert">Workspace unavailable. <button className="button button-outline" onClick={() => window.location.reload()}>Retry</button></p>
              : !liveWorkspace?.active ? <section className="panel production-empty"><h2>{liveWorkspace ? "Workspace inactive" : "No dealership found"}</h2>
                <p>Records are available when you belong to an active dealership.</p><Button to="/app">Workspace status</Button></section>
              : <WorkspaceRecords key={liveWorkspace.id + normalizedPath} org={liveWorkspace.id} search={search}
                  view={normalizedPath === "/app/stock" ? "stock" : normalizedPath === "/app/leads" ? "leads" : "tasks"} />}
          </div>
        </div>
      </main>
      <nav className="workspace-tabs" aria-label="Workspace shortcuts" inert={menuOpen}>
        {destinations.map(({ to, label, end, icon: Icon }) => (
          <NavLink key={to} to={to} end={end}>
            {({ isActive }) => <>
              <span><Icon size={24} filled={isActive} /></span>
              {label}
            </>}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

function WorkspaceRoute() {
  return <ClerkProtected><LiveWorkspaceRoute /></ClerkProtected>;
}

function LiveWorkspaceRoute() {
  const { userId } = useAuth();
  return <AppShell key={userId} identityKey={userId ?? ""} />;
}

function ResumeCheckout({ request }: { request: OnboardingRequestSummary }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!request.canResume || !hasApprovedLegalNotices ||
      !["pending_payment", "awaiting_billing_configuration"].includes(request.status) ||
      !["pending", "failed", "not_configured"].includes(request.payment_status)) return null;

  async function resume() {
    setBusy(true);
    setError("");
    try {
      const checkout = await startPaystackCheckout(request.id);
      window.location.assign(checkout.checkoutUrl);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to resume checkout.");
      setBusy(false);
    }
  }

  return <>
    <Button variant="outline" disabled={busy} onClick={resume}>
      {busy ? "Opening checkout…" : "Resume Paystack checkout · " + formatCurrencyMinor(request.due_today_minor)}
    </Button>
    {error && <p role="alert">{error}</p>}
  </>;
}

function ProductionWorkspaceHome({ workspace, request, services, appointmentStatus, loading, preview = false }: {
  preview?: boolean;
  workspace: Workspace | null;
  request: OnboardingRequestSummary | null;
  services: { service_code: string; status: string }[];
  appointmentStatus: string | null;
  loading: boolean;
}) {
  if (loading) return <section className="panel production-loading" role="status">Loading your company setup…</section>;
  if (!workspace) return <section className="panel production-empty"><span className="metric-icon metric-lime"><Crm.Store size={20} /></span><h2>Start with your dealership</h2><p>No dealership workspace is linked to this account yet. If you were invited to a team, accept that invitation first.</p><div><Button to="/onboarding">Set up a dealership <Crm.ArrowForward size={18} /></Button><Button to="/invite" variant="outline">Accept an invitation</Button></div></section>;
  const planName = request?.plan_code ? request.plan_code[0].toUpperCase() + request.plan_code.slice(1) : "No plan selected";
  const serviceLabel: Record<string, string> = { website_review: "Website review", website_build: "Dealership website", social_profile_setup: "Social profile setup", managed_social: "Managed social content" };
  return <>
    <section className="panel production-status-panel">
      <div className="production-status-head"><span className="production-status-icon"><Crm.Store size={20} /></span><span><small>YOUR DEALERSHIP</small><b>{workspace.name}</b><em>{workspace.branch}</em></span><span className="pending-pill">{request?.status?.replaceAll("_", " ") || "Setup in progress"}</span></div>
      <div className="production-payment-note"><Crm.Lock size={18} /><span><b>{request?.payment_status === "paid" ? "Paystack payment verified." : request?.payment_status === "pending" ? "Subscription payment is pending." : "Subscription payment has not started."}</b><small>{request?.payment_status === "paid" ? "Your recurring subscription is active. Service setup still follows the approved scope and schedule." : request?.payment_status === "pending" ? "Complete Paystack checkout to activate this plan." : "Complete Paystack checkout after billing terms and inclusive tax treatment are configured."}</small></span></div>
      {request && <div className="live-plan-summary"><div><small>REQUESTED PLAN</small><b>{planName} · {request.billing_interval === "annual" ? "Annual upfront" : "Monthly"}</b></div><div><small>PROPOSED SUBSCRIPTION</small><b>{formatCurrencyMinor(request.subscription_amount_minor)}{request.billing_interval === "monthly" ? " / month" : " / year"}</b></div><div><small>SETUP SERVICE</small><b>{formatCurrencyMinor(request.setup_fee_minor)}{request.setup_installments === 3 ? " · 3 instalments" : ""}</b></div></div>}
      {!preview && request && <ResumeCheckout request={request} />}
      {request?.tax_status === "configuration_required" && <p className="quote-pending">VAT treatment is still being configured, so the displayed prices are not a final payable quote.</p>}
    </section>
    <section className="panel production-checklist"><div className="panel-header"><div><span className="panel-kicker">A GOOD PLACE TO BEGIN</span><h2>Your first steps</h2></div><span className="tasks-counter">Ready after activation</span></div><div className="production-todo-list"><ProductionTodo title="Add or import vehicles" detail="Owners and managers can now import supported CSV files with duplicate review." /><ProductionTodo title="Capture your first customer enquiry" detail="Your lead workspace opens when the subscription is active." /><ProductionTodo title="Assign a customer follow-up" detail="Keep the next action visible for your team." /><ProductionTodo title="Invite your staff" detail="Team members join this dealership through an invitation." /><ProductionTodo title="Complete your selected service brief" detail="Website and social work needs an agreed scope and customer approval." /></div><Button to={preview ? "/demo/imports" : "/app/imports"} variant="outline">Import records <Crm.ArrowForward size={18} /></Button><Button to={preview ? "/demo/team" : "/app/team"} variant="outline">Manage team access <Crm.ArrowForward size={18} /></Button><p className="app-disclaimer">{preview ? "This setup example is separate from your sample stock and enquiries. No subscription or payment is created." : "These are setup reminders. No demo records are shown in a production company workspace."}</p></section>
    {(appointmentStatus || services.length > 0) && <section className="panel service-progress-panel"><div className="panel-header"><div><span className="panel-kicker">ASSISTANCE AND OPTIONAL SERVICES</span><h2>Setup progress</h2></div></div>{appointmentStatus && <div className="service-progress-row"><span className="progress-step-icon"><Crm.Schedule size={16} /></span><span><b>Meeting request</b><small>{appointmentStatus === "confirmed" ? "Appointment confirmed" : "Appointment requested · confirmation pending"}</small></span></div>}{services.map(service => <div className="service-progress-row" key={service.service_code}><span className="progress-step-icon"><Crm.Schedule size={16} /></span><span><b>{serviceLabel[service.service_code] ?? service.service_code}</b><small>{service.status.replaceAll("_", " ")} · work does not begin until activation and scope approval</small></span></div>)}<div className="service-progress-row"><span className="progress-step-icon"><Crm.Lock size={16} /></span><span><b>Secure data upload</b><small>Not enabled yet · upload opens after storage setup</small></span></div></section>}
  </>;
}

function ProductionTodo({ title, detail }: { title: string; detail: string }) {
  return <div className="production-todo-row"><Crm.RadioButtonUnchecked className="todo-empty-circle" size={20} /><span><b>{title}</b><small>{detail}</small></span><span className="todo-awaiting">Pending</span></div>;
}

function formatCurrencyMinor(amount: number) {
  return zarFormatter.format(amount / 100);
}

function Overview({ demo }: { demo: DemoSession }) {
  const remaining = tasks.filter(task => !demo.completed.includes(task.title));
  const appointments = tasks.filter(task => task.appointment);
  const nextAppointment = remaining.find(task => task.appointment);
  return (
    <>
      <div className="metric-grid">
        <MetricCard to="/demo/stock" label="Vehicles in stock" value={String(vehicles.length)} trend={`${vehicles.filter(car => car.daysInStock < 7).length} added in the last 7 days`} icon={<Crm.GarageHome size={22} />} tone="pine" />
        <MetricCard to="/demo/leads" label="Open enquiries" value={String(leads.length).padStart(2, "0")} trend={`${leads.filter(lead => lead.status === "Follow up").length} need a follow-up`} icon={<Crm.Group size={22} />} tone="mint" />
        <MetricCard to="/demo/tasks" label="Appointments today" value={String(appointments.length).padStart(2, "0")} trend={nextAppointment ? `Next at ${nextAppointment.time}` : "All completed"} icon={<Crm.CalendarMonth size={22} />} tone="gold" />
        <MetricCard to="/demo/tasks" label="Tasks to complete" value={String(remaining.length).padStart(2, "0")} trend={remaining.length ? "Due today" : "All completed"} icon={<Crm.TaskAlt size={22} />} tone="paper" />
      </div>
      <section className="panel stock-panel dashboard-stock-panel" aria-labelledby="recent-stock-heading">
        <div className="panel-header">
          <div><span className="panel-kicker">INVENTORY | PREVIEW</span><h2 id="recent-stock-heading">Recently added</h2></div>
          <Button to="/demo/stock" variant="quiet">View stock <Crm.ArrowForward size={16} /></Button>
        </div>
        <div className="stock-list">
          {vehicles.slice(0, 3).map(vehicle => <StockRow key={vehicle.id} vehicle={vehicle} />)}
        </div>
        <div className="stock-foot">
          <span><i className="stock-dot dot-green" /> {stockCount("Available")} available</span>
          <span><i className="stock-dot dot-amber" /> {stockCount("In preparation")} in prep</span>
          <span><i className="stock-dot dot-grey" /> {stockCount("Reserved")} reserved</span>
        </div>
      </section>
      <div className="dashboard-grid">
        <section className="panel performance-panel" aria-labelledby="activity-heading">
          <div className="panel-header">
            <div>
              <span className="panel-kicker">WORKSPACE ACTIVITY | PREVIEW</span>
              <h2 id="activity-heading">Activity this week</h2>
            </div>
            <span className="performance-period">Last 7 days</span>
          </div>
          <div className="activity-content">
            <Suspense fallback={<div className="activity-chart" aria-busy="true" />}>
              <ActivityChart />
            </Suspense>
            <div className="activity-summary">
              <div><span>New enquiries</span><b>{previewWeek.enquiries ?? "Unavailable"}</b><small><Crm.NorthEast size={16} /> Across the week</small></div>
              <div><span>Follow-ups done</span><b>{previewWeek.followUps ?? "Unavailable"}</b><small><Crm.Check size={16} /> Across the week</small></div>
            </div>
          </div>
          <details className="chart-summary">
            <summary>
              <span id="activity-summary">{previewWeek.peak
                ? `${previewWeek.peak.day} led the sample week with ${previewWeek.peak.total} activities.`
                : "Sample enquiries and follow-ups by day."}</span>
              <span className="chart-toggle"><span>View data</span><span>Hide data</span></span>
            </summary>
            <table>
              <caption>Sample activity for the preview week</caption>
              <thead><tr><th scope="col">Day</th><th scope="col">Enquiries</th><th scope="col">Follow-ups</th><th scope="col">Total</th></tr></thead>
              <tbody>
                {previewWeek.days.map(row => (
                  <tr key={row.day}>
                    <th scope="row">{row.day}</th>
                    <td>{row.enquiries ?? "Missing"}</td>
                    <td>{row.followUps ?? "Missing"}</td>
                    <td>{row.total ?? "Missing"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </section>
        <section className="panel attention-panel" aria-labelledby="attention-heading">
          <div className="panel-header">
            <div><span className="panel-kicker">MAKE THE MOST OF TODAY</span><h2 id="attention-heading">Needs your attention</h2></div>
            <Button to="/demo/tasks" variant="quiet">View all <Crm.ArrowForward size={16} /></Button>
          </div>
          <div className="attention-list">
            {remaining.slice(0, 3).map(task => {
              const { lead } = task;
              return <TaskRow key={task.title} initials={initials(lead.person)} person={lead.person}
                detail={task.lead.car.name} time={`Due ${task.time}`} status={lead.status}
                onOpen={() => demo.selectLead(lead)} />;
            })}
            {!remaining.length && <p className="app-disclaimer">All tasks completed for today.</p>}
          </div>
          <div className="attention-bottom">
            <span className="attention-clock"><Crm.Speed size={18} /> Your team's next step, at a glance.</span>
            <Link to="/demo/tasks">Open my day <Crm.NorthEast size={16} /></Link>
          </div>
        </section>
      </div>
      <div className="app-disclaimer">Real vehicle photos with sample prices, mileage and customer records.</div>
    </>
  );
}

function ComponentGallery() {
  return (
    <div className="component-gallery">
      <section className="panel gallery-intro">
        <img src="/brand/mzansi-road-mark.png" alt="" width="52" height="52" />
        <div><span className="panel-kicker">MZANSIMOTORSTACK | FOUNDATIONS</span><h2>Built for a clearer day at the dealership</h2><p>On phones, switch views with the bottom tabs and use the menu for account options.</p></div>
      </section>
      <div className="gallery-grid">
        <section className="panel gallery-panel"><div className="panel-header"><div><span className="panel-kicker">ACTIONS</span><h2>Buttons and links</h2></div></div><div className="gallery-actions"><Button to="/demo">Primary action <Crm.ArrowForward size={18} /></Button><Button to="/demo/stock" variant="dark">Open stock</Button><Button to="/demo/leads" variant="outline">Secondary action</Button><Button to="/demo/tasks" variant="quiet">Quiet action</Button></div></section>
        <section className="panel gallery-panel"><div className="panel-header"><div><span className="panel-kicker">FIELDS</span><h2>Search and selection</h2></div></div><label className="gallery-field">Vehicle or customer<input type="search" placeholder="e.g. Corolla Cross" /></label><label className="gallery-field">Stock status<select defaultValue="available"><option value="available">Available</option><option value="prep">In preparation</option><option value="reserved">Reserved</option></select></label></section>
        <section className="panel gallery-panel"><div className="panel-header"><div><span className="panel-kicker">STATUS</span><h2>Clear state labels</h2></div></div><div className="gallery-statuses"><span className="table-status status-available"><i />Available</span><span className="table-status status-reserved"><i />Reserved</span><span className="task-status status-new">New enquiry</span><span className="task-status status-progress">In preparation</span></div></section>
        <section className="panel gallery-panel"><div className="panel-header"><div><span className="panel-kicker">RECORDS</span><h2>Vehicle summary</h2></div><span className="task-status status-available">Available</span></div><StockRow vehicle={vehicleById("cross")} /></section>
        <section className="panel gallery-panel gallery-wide"><div className="panel-header"><div><span className="panel-kicker">FEEDBACK</span><h2>Save and empty states</h2></div></div><div className="gallery-feedback" role="status"><Crm.Check size={18} /><span><b>Changes saved</b><small>Your vehicle details are up to date.</small></span></div><div className="gallery-empty"><Crm.DirectionsCar size={20} /><b>No vehicles match this search</b><span>Try a different model or clear the stock filter.</span></div></section>
        <section className="panel gallery-panel"><div className="panel-header"><div><span className="panel-kicker">METRICS</span><h2>Quiet performance summary</h2></div></div><div className="gallery-metrics"><div><span>Available stock</span><b>{stockCount("Available")}</b></div><div><span>Open enquiries</span><b>{leads.length}</b></div><div><span>Price total</span><b>R {(vehicles.reduce((sum, car) => sum + car.price, 0) / 1_000_000).toFixed(1)}m</b></div></div><div className="gallery-chart" role="img" aria-label="Illustrative weekly enquiry activity chart"><i style={{ height: "42%" }} /><i style={{ height: "68%" }} /><i style={{ height: "54%" }} /><i style={{ height: "78%" }} /><i style={{ height: "60%" }} /><i style={{ height: "91%" }} /><i style={{ height: "72%" }} /></div><div className="gallery-legend"><span><i />Enquiries this week</span><span>Illustrative preview values</span></div></section>
        <section className="panel gallery-panel"><div className="panel-header"><div><span className="panel-kicker">ACTIVITY</span><h2>Record history and checklist</h2></div><button className="icon-button" aria-label="More activity options"><Crm.MoreHoriz size={20} /></button></div><ol className="gallery-timeline"><li><i /><span><b>New enquiry received</b><small>Thandi Ndlovu · Toyota Corolla Cross · Today, 09:12</small></span></li><li><i /><span><b>Viewing scheduled</b><small>Tomorrow, 14:30 · Dealership floor</small></span></li></ol><div className="gallery-checklist"><span><Crm.Check size={16} /> Confirm buyer details</span><span><Crm.RadioButtonUnchecked size={18} /> Prepare vehicle for viewing</span></div><button className="button button-outline" disabled>Save changes</button></section>
      </div>
      <GalleryExtended />
    </div>
  );
}

function GalleryExtended() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const drawerRef = useRef<HTMLDialogElement>(null);
  const [toast, setToast] = useState("");
  const [selected, setSelected] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const example = vehicleById(pageNumber === 1 ? "cross" : "polo");
  return <>
    <div className="gallery-grid">
      <section className="panel gallery-panel">
        <div className="panel-header"><div><span className="panel-kicker">NAVIGATION</span><h2>Menus and overlays</h2></div></div>
        <div className="gallery-actions">
          <details className="gallery-menu"><summary className="button button-outline">Record actions <Crm.ExpandMore size={18} /></summary><div><Link to="/demo/stock">View stock</Link><Link to="/demo/leads">View enquiries</Link></div></details>
          <button className="button button-outline" onClick={() => drawerRef.current?.showModal()}>Open drawer</button>
          <button className="button button-dark" onClick={() => dialogRef.current?.showModal()}>Open dialog</button>
          <span className="gallery-tooltip-wrap"><button className="icon-button" aria-label="About preview data" aria-describedby="gallery-tooltip"><Crm.Help size={20} /></button><span id="gallery-tooltip" role="tooltip">Gallery records are illustrative.</span></span>
        </div>
        <p className="gallery-hint">Press Escape to close either overlay.</p>
      </section>
      <section className="panel gallery-panel">
        <div className="panel-header"><div><span className="panel-kicker">FEEDBACK</span><h2>Alerts and system states</h2></div></div>
        <div className="gallery-state gallery-state-error" role="alert"><Crm.Close size={18} /><span><b>Could not save</b><small>Check the highlighted fields and try again.</small></span></div>
        <div className="gallery-state"><Crm.Lock size={18} /><span><b>Owner access required</b><small>Only an owner can invite staff.</small></span></div>
        <div className="gallery-state" role="status"><Crm.Schedule size={18} /><span><b>Loading records</b><small>Getting the latest stock list…</small></span></div>
        <button className="button button-outline" onClick={() => setToast("Preview changes saved")}>Show toast</button>
        {toast && <div className="gallery-toast" role="status"><Crm.Check size={18} /> {toast}<button className="icon-button" aria-label="Dismiss toast" onClick={() => setToast("")}><Crm.Close size={18} /></button></div>}
      </section>
      <section className="panel gallery-panel gallery-wide">
        <div className="panel-header"><div><span className="panel-kicker">DATA</span><h2>Table, selection and pagination</h2></div></div>
        <div className="gallery-table-scroll"><table className="gallery-table"><thead><tr><th scope="col">Select</th><th scope="col">Vehicle</th><th scope="col">Status</th><th scope="col">Price</th></tr></thead><tbody><tr><td><input type="checkbox" aria-label={`Select ${example.name}`} checked={selected} onChange={event => setSelected(event.target.checked)} /></td><td><VehiclePreview className="lead-car-name" vehicle={example}>{example.name}</VehiclePreview></td><td><span className="table-status status-available">{example.status}</span></td><td>{askingPrice(example)}</td></tr></tbody></table></div>
        <div className="gallery-table-footer"><button className="button button-outline" disabled={!selected} onClick={() => setToast("Bulk actions are preview only")}>Bulk action</button><nav aria-label="Gallery table pages"><button className="button button-quiet" disabled={pageNumber === 1} onClick={() => {setPageNumber(1); setSelected(false);}}>Previous</button><span>Page {pageNumber} of 2</span><button className="button button-quiet" disabled={pageNumber === 2} onClick={() => {setPageNumber(2); setSelected(false);}}>Next</button></nav></div>
      </section>
    </div>
    <dialog ref={dialogRef} className="gallery-dialog" aria-labelledby="gallery-dialog-title"><form method="dialog"><span className="panel-kicker">PREVIEW DIALOG</span><h2 id="gallery-dialog-title">Confirm this action</h2><p>This example will not change dealership data.</p><div className="gallery-actions"><button type="submit" className="button button-outline">Cancel</button><button type="submit" className="button button-primary">Confirm preview</button></div></form></dialog>
    <dialog ref={drawerRef} className="gallery-dialog gallery-drawer" aria-labelledby="gallery-drawer-title"><form method="dialog"><div className="panel-header"><h2 id="gallery-drawer-title">Record details</h2><button type="submit" className="icon-button" aria-label="Close drawer"><Crm.Close size={20} /></button></div><StockRow vehicle={vehicleById("cross")} /><span className="table-status status-available">Available</span></form></dialog>
  </>;
}

function MetricCard({
  to,
  label,
  value,
  trend,
  icon,
  tone,
}: {
  label: string;
  value: string;
  trend: string;
  icon: React.ReactNode;
  tone: string;
  to: string;
}) {
  return (
    <Link className="metric-card" to={to}>
      <div className={`metric-icon metric-${tone}`}>{icon}</div>
      <span className="metric-label">{label}</span>
      <strong className="metric-value">{value}</strong>
      <span className="metric-trend">{trend}</span>
      <Crm.NorthEast className="metric-arrow" size={18} />
    </Link>
  );
}
function TaskRow({
  initials,
  person,
  detail,
  time,
  status,
  onOpen,
}: {
  onOpen: () => void;
  initials: string;
  person: string;
  detail: string;
  time: string;
  status: string;
}) {
  return (
    <button type="button" className="task-row" aria-haspopup="dialog" onClick={onOpen}>
      <span className="task-avatar">{initials}</span>
      <span className="task-description">
        <b>{person}</b>
        <span>{detail}</span>
      </span>
      <span
        className={`task-status ${status === "New enquiry" ? "status-new" : status === "Appointment" ? "status-available" : "status-progress"}`}
      >
        {status}
      </span>
      <time>{time}</time>
      <Crm.NorthEast size={16} className="task-open" />
    </button>
  );
}
function CompletionToggle({ task, done, onToggle }: { task: string; done: boolean; onToggle: () => void }) {
  return (
    <button
      className={`task-check ${done ? "checked" : ""}`}
      aria-label={`${done ? "Reopen" : "Complete"} ${task}`}
      aria-pressed={done}
      onClick={onToggle}
    >
      <Crm.Check size={18} />
    </button>
  );
}

function StockPage({ search }: { search: string }) {
  const [filter, setFilter] = useState("All stock");
  const filters = ["All stock", ...stockStatuses] as const;
  const query = search.trim().toLowerCase();
  const rows = vehicles.filter(car => {
    const fields = [car.name, car.variant, car.year, car.colour, car.fuel, car.gearbox, car.status];
    return (filter === "All stock" || car.status === filter) && fields.join(" ").toLowerCase().includes(query);
  });
  return (
    <>
      <div className="table-toolbar">
        <div className="table-filters" role="group" aria-label="Filter vehicles by stock status">
          {filters.map((item) => <button key={item} className={`filter-pill ${filter === item ? "active" : ""}`} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}<span>{item === "All stock" ? vehicles.length : stockCount(item)}</span></button>)}
        </div>
        <span className="table-result-count" aria-live="polite">{rows.length} shown</span>
      </div>
      <section className="panel data-panel vehicle-records" aria-label="Preview vehicle inventory">
        <div className="data-table-head"><span>VEHICLE</span><span>STOCK STATUS</span><span>ADDED</span><span>ASKING PRICE</span></div>
        {rows.map(car => <div className="data-table-row" key={car.id}>
          <VehiclePreview className="table-vehicle" vehicle={car}>
            <span>
              <b>{car.name}</b>
              <small>{car.year} · {car.variant}</small>
              <small>{mileage(car)} · {car.gearbox} · {car.fuel}</small>
            </span>
          </VehiclePreview>
          <span className={`table-status ${car.status === "Available" ? "status-available" : car.status === "Reserved" ? "status-reserved" : "status-progress"}`}><i />{car.status}</span>
          <span className="table-muted">{stockDate(car.daysInStock)}</span>
          <b className="currency-value">{askingPrice(car)}</b>
        </div>)}
        {rows.length === 0 && <div className="table-empty" role="status">No vehicles match this search and filter.</div>}
      </section>
      <div className="app-disclaimer">Prices, mileage and availability are examples.</div>
    </>
  );
}

function LeadsPage({ search, demo }: { search: string; demo: DemoSession }) {
  const [filter, setFilter] = useState("All enquiries");
  const filters = ["All enquiries", "New enquiry", "Follow up", "Appointment"];
  const rows = leads.filter(lead => {
    const fields = [lead.person, lead.car.name, lead.status, lead.source, demo.owner(lead)];
    return (filter === "All enquiries" || lead.status === filter) && fields.join(" ").toLowerCase().includes(search.trim().toLowerCase());
  });
  return <section className="panel data-panel lead-records" aria-label="Preview customer enquiries">
    <div className="table-toolbar">
      <div className="table-filters" role="group" aria-label="Filter enquiries by status">
        {filters.map((item) => <button key={item} className={`filter-pill ${filter === item ? "active" : ""}`} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}<span>{item === "All enquiries" ? leads.length : leads.filter(lead => lead.status === item).length}</span></button>)}
      </div>
      <span className="table-result-count" aria-live="polite">{rows.length} shown</span>
    </div>
    <div className="data-table-head lead-table-head"><span>PERSON</span><span>INTERESTED IN</span><span>STATUS</span><span>LAST ACTIVITY</span></div>
    {rows.map((lead, i) => <div className="data-table-row lead-table-row" key={lead.person}>
      <button type="button" className="lead-person" aria-haspopup="dialog" onClick={() => demo.selectLead(lead)}>
        <span className={`task-avatar lead-color-${i % 4}`}>{initials(lead.person)}</span>
        <span><b>{lead.person}</b><small>{lead.source} · {demo.owner(lead)}</small></span>
      </button>
      <VehiclePreview className="lead-car-name" vehicle={lead.car}>{lead.car.name}</VehiclePreview>
      <span className={`task-status ${lead.status === "New enquiry" ? "status-new" : lead.status === "Appointment" ? "status-available" : "status-progress"}`}>{lead.status}</span>
      <span className="table-muted">{lead.time}</span>
    </div>)}
    {rows.length === 0 && <div className="table-empty" role="status">No enquiries match this search and filter.</div>}
  </section>;
}

function TasksPage({ search, demo }: { search: string; demo: DemoSession }) {
  const today = new Date();
  const { completed, toggleTask } = demo;
  const rows = tasks.filter(task => [task.title, task.lead.car.name, task.detail].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  const nextTask = tasks.find(task => !completed.includes(task.title));
  return <>
    <div className="myday-overview">
      <div className="day-date-card"><span>{today.toLocaleDateString("en-ZA", { weekday: "long" })}</span><b>{today.getDate()}</b><small>{today.toLocaleDateString("en-ZA", { month: "long", year: "numeric" })}</small><div><i /> JOHANNESBURG, SA</div></div>
      <div className="myday-stats" aria-live="polite">
        <div><span>To do today</span><b>{String(tasks.length - completed.length).padStart(2, "0")}</b><small>Across your workspace</small></div>
        <div><span>Completed</span><b>{String(completed.length).padStart(2, "0")}</b><small>Marked done today</small></div>
        <div><span>Coming up next</span><b>{nextTask?.time ?? "—"}</b><small>{nextTask?.title ?? "No more preview tasks"}</small></div>
      </div>
    </div>
    <section className="panel myday-panel">
      <div className="panel-header"><div><span className="panel-kicker">A GOOD PLACE TO BEGIN</span><h2>Your next steps</h2></div><span className="tasks-counter">{rows.length} shown</span></div>
      {rows.map(task => <div className="myday-row" key={task.title}>
        <CompletionToggle task={task.title} done={completed.includes(task.title)} onToggle={() => toggleTask(task.title)} />
        <div><b>{task.title}</b><span>{task.lead.car.name} · {task.detail}</span></div>
        <span className="myday-time">{task.time}</span>
        <VehiclePreview className="task-car" vehicle={task.lead.car} />
      </div>)}
      {rows.length === 0 && <div className="table-empty" role="status">No tasks match this search.</div>}
    </section>
    <div className="app-disclaimer">Task changes appear on Overview and reset when you refresh.</div>
  </>;
}

export default function App() {
  const location = useLocation();
  const navigation = useNavigationType();
  useLayoutEffect(() => {
    if (navigation !== "POP" && !location.hash) window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname, location.hash, navigation]);
  useEffect(() => {
    const titles: Record<string, string> = {
      "/": "Car Ads & Dealership CRM | MzansiMotorStack",
      "/pricing": "Pricing | mzansiMotorStack",
      "/contact": "Contact us | MzansiMotorStack",
      "/privacy": "Privacy policy | mzansiMotorStack",
      "/terms": "Terms of service | mzansiMotorStack",
      "/tutorial": "Setup tutorial | mzansiMotorStack",
      "/signup": "Create your account | MzansiMotorStack",
      "/login": "Sign in | MzansiMotorStack",
    };
    document.title = titles[location.pathname] ?? "mzansiMotorStack — Dealership operations, in one place";
  }, [location.pathname]);
  if (isDemoWorkspace(location.pathname, appMode)) {
    if (/^\/app\b/i.test(location.pathname)) return <Navigate replace to={location.pathname.replace(/^\/app/i, "/demo")} />;
    return <Suspense fallback={<main className="route-loading" role="status">Loading sample workspace…</main>}><DemoWorkspace /></Suspense>;
  }
  return (
    <Suspense fallback={<main className="route-loading" role="status">Loading your workspace…</main>}>
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/pricing" element={<Pricing />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/tutorial" element={<Tutorial />} />
      <Route path="/privacy" element={<PrivacyNotice />} />
      <Route path="/terms" element={<TermsNotice />} />
      <Route path="/start" element={<Navigate to={startDestination(location.search)} replace />} />
      <Route path="/invite" element={<Navigate to={{ pathname: "/accept-invite", search: location.search }} replace />} />
      <Route path="/signup/*" element={<PublicAuth mode="signup" />} />
      <Route path="/login/*" element={<PublicAuth mode="login" />} />
      <Route path="/account/*" element={<ClerkProtected><AccountPage /></ClerkProtected>} />
      <Route path="/accept-invite" element={<AcceptInvitePage />} />
      <Route path="/onboarding" element={isPreviewMode ? <OnboardingWizard /> : <ClerkProtected><OnboardingWizard /></ClerkProtected>} />
      <Route path="/app/team" element={<ClerkProtected><InviteStaffPage /></ClerkProtected>} />
      <Route path="/access-denied" element={<main className="clerk-auth-page"><Brand /><h1>You don’t have access to this dealership</h1><p>Ask a dealership owner to invite you with the correct work email and role.</p><Link className="button button-dark" to="/account">Manage your account</Link></main>} />
      <Route path="/app" element={<WorkspaceRoute />} />
      <Route path="/app/stock" element={<WorkspaceRoute />} />
      <Route path="/app/leads" element={<WorkspaceRoute />} />
      <Route path="/app/tasks" element={<WorkspaceRoute />} />
      <Route path="/app/imports" element={<WorkspaceRoute />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    <AssistantHost />
    </Suspense>
  );
}
