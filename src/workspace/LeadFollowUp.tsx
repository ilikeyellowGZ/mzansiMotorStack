import { useEffect, useState } from "react";
import { contactChannels, followUpTime, loadFollowUp, saveFollowUp, type FollowUp } from "./followUp";

type Props = {
  org: string;
  id: string;
  busy: boolean;
  error: string;
  cancel: () => void;
  save: (change: () => Promise<void>, message: string) => Promise<void>;
};

export function LeadFollowUp({ org, id, busy, error, cancel, save }: Props) {
  const [lead, setLead] = useState<FollowUp | null>(null);
  const [failed, setFailed] = useState(false);
  const [channel, setChannel] = useState("");
  const [time, setTime] = useState("");

  useEffect(() => {
    let active = true;
    loadFollowUp(org, id).then(result => {
      if (!active) return;
      setChannel(result.preferred_contact_channel ?? "");
      setTime(followUpTime(result.follow_up_at));
      setLead(result);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [org, id]);

  const changed = lead && (time !== followUpTime(lead.follow_up_at) ||
    channel !== (lead.preferred_contact_channel ?? ""));
  return <form className="lead-follow-up" aria-label="Customer follow-up" onSubmit={event => {
    event.preventDefault();
    if (lead && changed) {
      void save(() => saveFollowUp(org, lead, channel, time), "Follow-up saved. No message was sent.");
    }
  }}>
    <h3>Customer follow-up</h3>
    {failed ? <p role="alert">Could not load the follow-up. Cancel and refresh the list.</p>
      : !lead ? <p role="status">Loading follow-up…</p> : <>
        <p>Record the buyer’s preference for this enquiry. Saving won’t send a message or change consent.</p>
        {channel === "whatsapp" && <p>WhatsApp is for tracking only. Selecting it won’t connect a dealership account.</p>}
        {channel === "sms" && <p>SMS is for tracking only. The date won’t trigger an SMS reminder.</p>}
        <fieldset disabled={busy}>
          <label className="field">Preferred contact channel
            <select value={channel} onChange={e => setChannel(e.target.value)}>
              <option value="">Not recorded</option>
              {Object.entries(contactChannels).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
            </select>
          </label>
          <label className="field">Next follow-up (South Africa)
            <input type="datetime-local" value={time} onChange={e => setTime(e.target.value)} />
          </label>
        </fieldset>
      </>}
    {error && <p role="alert">{error}</p>}
    <div className="record-actions">
      {lead && <button className="button button-primary" disabled={busy || !changed}>{busy ? "Saving…" : "Save follow-up"}</button>}
      {time && <button className="button button-outline" type="button" disabled={busy} onClick={() => setTime("")}>Clear date</button>}
      <button className="button button-outline" type="button" disabled={busy} onClick={cancel}>Cancel</button>
    </div>
  </form>;
}
