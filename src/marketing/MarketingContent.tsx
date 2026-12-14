import {
  ArrowRight,
  Building2,
  CarFront,
  Check,
  ChevronDown,
  Megaphone,
  ShieldCheck,
  UsersRound,
  WalletCards,
} from "lucide-react";
import { Link } from "react-router-dom";
import { CampaignStats } from "./CampaignStats";
import { HeroTutorial } from "./HeroTutorial";
import { PromoVideo } from "./PromoVideo";
import "./marketing.css";

const sampleEnquiries = [
  { initials: "NM", name: "Naledi M.", vehicle: "Toyota Corolla Cross", status: "New enquiry", tone: "new" },
  { initials: "TS", name: "Thabo S.", vehicle: "Volkswagen Polo", status: "Test drive", tone: "booked" },
  { initials: "LD", name: "Lerato D.", vehicle: "Ford Ranger", status: "Follow-up due", tone: "due" },
];

const setupSteps = [
  { icon: Building2, title: "Set up your dealership", description: "Create a workspace for your company and add your first branch." },
  { icon: Megaphone, title: "Choose what to advertise", description: "Pick vehicles to promote and approve the creative for your campaigns." },
  { icon: UsersRound, title: "Follow up with buyers", description: "Give enquiries an owner and track the next step in your CRM." },
];

const questions = [
  { question: "Who owns the advertising accounts?", answer: "Your dealership owns its ad accounts and data. We manage campaigns with your permission." },
  { question: "Is the advertising budget included in my plan?", answer: "The plan covers the services listed for your package. You set your media budget and pay that spend directly to Meta." },
  { question: "Can I try the CRM before signing up?", answer: "Yes. The demo uses sample data so you can explore stock, leads and daily tasks before creating a workspace." },
];

export function MarketingContent() {
  return (
    <>
      <section className="marketing-hero" aria-labelledby="marketing-title">
        <div className="marketing-wrap marketing-hero-layout">
          <div className="marketing-hero-copy">
            <p className="brand-label"><CarFront size={16} /> For South African dealerships</p>
            <h1 id="marketing-title">Better car ads.<br />A clearer <span>sales pipeline.</span></h1>
            <p className="marketing-hero-description">
              Showcase your stock on Facebook and Instagram, then manage buyer
              enquiries and follow-ups in one dealership CRM.
            </p>
            <div className="marketing-actions">
              <Link className="button button-dark marketing-button" to="/demo">
                Explore the CRM <ArrowRight size={17} />
              </Link>
              <Link className="button button-outline marketing-button" to="/pricing">View plans</Link>
            </div>
          </div>
        </div>

        <PromoVideo />

        <ul className="marketing-wrap marketing-trust" aria-label="How we work">
          <li><ShieldCheck size={20} /> Your dealership owns its ad accounts</li>
          <li><WalletCards size={20} /> Ad spend paid directly to Meta</li>
          <li><Check size={20} /> You approve the creative</li>
        </ul>
      </section>

      <section className="marketing-wrap marketing-section" id="platform" aria-labelledby="platform-title">
        <div className="marketing-section-heading">
          <h2 id="platform-title">From the forecourt to the follow-up.</h2>
          <p>Promote the vehicles you want to sell and give your sales team a clear view of the enquiries that come in.</p>
        </div>
        <div className="marketing-feature-grid">
          <article className="marketing-feature" id="car-ads" aria-labelledby="car-ads-title">
            <div className="marketing-feature-art marketing-feature-ad">
              <img src="/marketing/campaign-suv.webp" alt="White crossover on a dealership forecourt" width="960" height="640" loading="lazy" decoding="async" />
              <div className="marketing-ad-caption">
                <span className="marketing-visual-icon"><Megaphone size={18} /></span>
                <span><small>Sample campaign</small><strong>Book a test drive</strong></span>
              </div>
            </div>
            <div className="marketing-feature-body">
              <h3 id="car-ads-title">Car ads built around your stock.</h3>
              <p>Show buyers the vehicles you have on the floor with managed Facebook and Instagram campaigns and creative you approve.</p>
              <Link className="marketing-text-link" to="/pricing">View advertising plans <ArrowRight size={16} /></Link>
            </div>
          </article>

          <article className="marketing-feature" id="crm" aria-labelledby="crm-title">
            <div className="marketing-feature-art marketing-feature-crm">
              <div className="marketing-crm-preview">
                <div className="marketing-crm-heading">
                  <div><small>Dealership CRM</small><strong>Buyer enquiries</strong></div>
                  <span>Sample data</span>
                </div>
                <ul>
                  {sampleEnquiries.map(({ initials, name, vehicle, status, tone }) => (
                    <li key={name}>
                      <span className="marketing-initials" aria-hidden="true">{initials}</span>
                      <span className="marketing-lead-name"><strong>{name}</strong><small>{vehicle}</small></span>
                      <span className={`marketing-status marketing-status-${tone}`}>{status}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="marketing-feature-body">
              <h3 id="crm-title">A CRM for the next conversation.</h3>
              <p>Keep buyer details, vehicle interests and follow-ups together, so your team can see who needs a call and what to do next.</p>
              <Link className="marketing-text-link" to="/demo/leads">Try the lead inbox <ArrowRight size={16} /></Link>
            </div>
          </article>
        </div>
        <CampaignStats />
        <HeroTutorial />
      </section>

      <section className="marketing-wrap marketing-section" id="how-it-works" aria-labelledby="setup-title">
        <div className="marketing-setup">
          <div className="marketing-setup-copy">
            <h2 id="setup-title">Get your dealership set up.</h2>
            <p>Bring your stock, marketing and sales team into one workspace.</p>
            <Link className="button marketing-button" to="/start">Start your workspace <ArrowRight size={17} /></Link>
          </div>
          <ol className="marketing-steps">
            {setupSteps.map(({ icon: Icon, title, description }) => (
              <li key={title}>
                <span className="marketing-visual-icon"><Icon size={21} /></span>
                <div><h3>{title}</h3><p>{description}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="marketing-wrap marketing-section marketing-faq" aria-labelledby="marketing-faq-title">
        <div className="marketing-section-heading">
          <h2 id="marketing-faq-title">A few things to know.</h2>
          <p>Here’s how the plans, ad spend and CRM demo work.</p>
        </div>
        <div className="marketing-faq-list">
          {questions.map(({ question, answer }) => (
            <details key={question}>
              <summary>{question}<ChevronDown size={18} aria-hidden="true" /></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
