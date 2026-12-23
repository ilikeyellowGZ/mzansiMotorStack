import { useEffect, useState } from "react";
import { TeamAccess, type Invitation, type Member } from "../auth/ClerkAuth";
import { Close } from "../brand/CrmIcons";
import { leads, tasks } from "./activity";
import { StockRow } from "./VehiclePreview";

type Lead = typeof leads[number];
const sampleEmail = "staff@example.com";

export function useDemoSession(path: string) {
  const [completed, setCompleted] = useState<string[]>([]);
  const [selected, selectLead] = useState<Lead | null>(null);
  const [owners, setOwners] = useState<Record<string, string>>({});
  const [members, setMembers] = useState<Member[]>([
    { user_id: "alex", role: "owner", status: "active" },
    { user_id: "ayanda", role: "salesperson", status: "active" },
  ]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [notice, setNotice] = useState("");

  useEffect(() => { selectLead(null); }, [path]);

  function toggleTask(title: string) {
    setCompleted(current => current.includes(title)
      ? current.filter(item => item !== title) : [...current, title]);
  }

  function owner(lead: Lead) {
    return owners[lead.person] ?? (lead.status === "New enquiry" ? "Unassigned" : "Alex Morgan");
  }

  function assign(lead: Lead, name: string) {
    setOwners(current => ({ ...current, [lead.person]: name }));
  }

  function invite(role: "manager" | "salesperson") {
    const expires = new Date();
    expires.setDate(expires.getDate() + 7);
    setInvitations(current => [
      { id: String(current.length), email: sampleEmail, role, status: "pending", expires_at: expires.toISOString() },
      ...current,
    ]);
    setNotice("Sample invitation created. No email was sent.");
  }

  function revoke(id: string) {
    setInvitations(current => current.map(row => row.id === id ? { ...row, status: "revoked" } : row));
    setNotice("Sample invitation revoked.");
  }

  function suspend(id: string) {
    setMembers(current => current.map(row => row.user_id === id ? { ...row, status: "suspended" } : row));
    setNotice("Sample access suspended.");
  }

  return { completed, toggleTask, selected, selectLead, owner, assign, members, invitations, notice, invite, revoke, suspend };
}

export type DemoSession = ReturnType<typeof useDemoSession>;

export function SampleTeam({ demo }: { demo: DemoSession }) {
  return <TeamAccess members={demo.members} invitations={demo.invitations} email={sampleEmail}
    busy={false} canInvite={!demo.invitations.some(row => row.status === "pending")}
    notice={demo.notice} sendInvitation={demo.invite} revokeInvitation={demo.revoke} suspendMember={demo.suspend} />;
}

export function EnquiryDrawer({ demo }: { demo: DemoSession }) {
  const lead = demo.selected;
  if (!lead) return null;
  const task = tasks.find(item => item.lead === lead);
  const done = task && demo.completed.includes(task.title);
  const owner = demo.owner(lead);
  const canAssign = demo.members.some(member => member.user_id === "ayanda" && member.status === "active");
  const assignee = canAssign && owner !== "Ayanda" ? "Ayanda" : "Alex Morgan";

  return <dialog ref={node => node?.showModal()} onClose={() => demo.selectLead(null)}
    className="gallery-dialog gallery-drawer enquiry-drawer" aria-labelledby="enquiry-name">
    <form method="dialog">
      <div className="panel-header">
        <span className="panel-kicker">SAMPLE ENQUIRY</span>
        <button type="submit" className="icon-button" aria-label="Close enquiry"><Close size={20} /></button>
      </div>
      <h2 id="enquiry-name">{lead.person}</h2>
      <p>{lead.source} · {lead.status} · {lead.time}</p>
      <StockRow vehicle={lead.car} />
      <div className="gallery-field">
        <span role="status">Enquiry owner · {owner}</span>
        {owner !== assignee && <button type="button" className="button button-outline" onClick={() => demo.assign(lead, assignee)}>Assign to {assignee}</button>}
      </div>
      {task && <>
        <div className="gallery-timeline"><div><b>{task.title}</b><small>Today, {task.time} · {task.detail}</small></div></div>
        <button type="button" className="button button-primary" onClick={() => demo.toggleTask(task.title)}>
          {done ? "Reopen task" : "Complete task"}
        </button>
      </>}
      <p>Changes stay in this demo. No messages are sent.</p>
    </form>
  </dialog>;
}
