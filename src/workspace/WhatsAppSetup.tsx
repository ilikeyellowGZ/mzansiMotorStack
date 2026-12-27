import { useEffect, useState } from "react";
import { reviewWhatsAppSetup } from "./reviewWhatsAppSetup";

function SetupReview({ org }: { org: string }) {
  const [review, setReview] = useState<Awaited<ReturnType<typeof reviewWhatsAppSetup>> | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    reviewWhatsAppSetup(org).then(
      result => { if (active) setReview(result); },
      () => { if (active) setFailed(true); },
    );
    return () => { active = false; };
  }, [org, attempt]);

  if (failed) return <div>
    <p role="alert">Couldn’t verify dealership access. WhatsApp setup and sending are unavailable.</p>
    <button type="button" className="button button-outline"
      onClick={() => { setFailed(false); setAttempt(n => n + 1); }}>Retry access check</button>
  </div>;
  if (!review || review.organizationId !== org) return <p role="status">Checking dealership access…</p>;

  return <div>
    <h3>{review.organizationName} · WhatsApp not configured</h3>
    <p>WhatsApp is optional. As an owner or manager, you can review the requirements here.
      Linking your dealership’s own WhatsApp Business account and number is unavailable.</p>
    <ul>
      <li>Setup requires secure authorization through Meta and protected storage for each dealership. Both are unavailable here.</li>
      <li>Only service replies verified to be free would qualify. This app can’t verify the customer-service window,
        account-wide usage or billing eligibility. Activity outside this app can affect eligibility.</li>
      <li>Business-initiated follow-up templates may incur charges and are disabled. SMS is for tracking only.</li>
    </ul>
    <p>Lead preferences don’t opt the dealership in or grant customer consent. No messages will be sent.</p>
    <button type="button" className="button button-outline" disabled>Connect dealership WhatsApp</button>
  </div>;
}

export function WhatsAppSetup({ org }: { org: string }) {
  const [open, setOpen] = useState(false);
  return <details className="whatsapp-setup" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>WhatsApp setup · Connection unavailable</summary>
    {open && <SetupReview key={org} org={org} />}
  </details>;
}
