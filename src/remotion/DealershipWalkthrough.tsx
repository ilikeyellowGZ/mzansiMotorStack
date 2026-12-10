import { loadFont } from "@remotion/google-fonts/DMSans";
import type { ReactNode } from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  Interactive,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import "./walkthrough.css";

const { fontFamily } = loadFont("normal", {
  weights: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
});
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const easeOut = { ...clamp, easing: Easing.out(Easing.cubic) };
const numberFormat = new Intl.NumberFormat("en-US");
const car = "Toyota Corolla Cross";
const adSpend = 3000;

function useSeconds() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame / fps;
}

function Canvas({ children, surface = "paper" }: {
  children: ReactNode;
  surface?: "paper" | "light" | "pine";
}) {
  return <AbsoluteFill className={"film-canvas film-canvas--" + surface}>{children}</AbsoluteFill>;
}

function Reveal({ name, at, children, className }: {
  name: string;
  at: number;
  children: ReactNode;
  className: string;
}) {
  const time = useSeconds();
  return (
    <Interactive.Div
      name={name}
      className={className}
      style={{
        opacity: interpolate(time, [at, at + 0.22], [0, 1], easeOut),
        translate: "0px " + interpolate(time, [at, at + 0.32], [22, 0], easeOut) + "px",
      }}
    >
      {children}
    </Interactive.Div>
  );
}

function Intro({ returnToOpening = false }: { returnToOpening?: boolean }) {
  const time = useSeconds();
  return (
    <AbsoluteFill style={{
      clipPath: returnToOpening
        ? "inset(0 " + interpolate(time, [0, 0.28], [100, 0], easeOut) + "% 0 0)"
        : undefined,
    }}>
      <Canvas>
        <div className="film-intro">
          <span className="film-signature">
            <Img src={staticFile("brand/mzansi-road-mark.png")} alt="" />
            MzansiMotorStack
          </span>
          <Interactive.H1 name="Opening title">
            From <mark>ad click</mark>
          </Interactive.H1>
          <Reveal name="Title continuation" at={0.34} className="film-intro-line">
            to test drive.
          </Reveal>
        </div>
      </Canvas>
    </AbsoluteFill>
  );
}

function ProductWindow({ name, className, children, tilt = 0, focusAt }: {
  name: string;
  className: string;
  children: ReactNode;
  tilt?: number;
  focusAt?: number;
}) {
  const time = useSeconds();
  const focus = focusAt === undefined ? 0 : interpolate(time, [focusAt, focusAt + 0.45], [0, 0.045], easeOut);
  return (
    <Interactive.Div
      name={name}
      className={"film-window " + className}
      style={{
        opacity: interpolate(time, [0.08, 0.42], [0, 1], easeOut),
        translate: "0px " + interpolate(time, [0.08, 0.7], [44, 0], easeOut) + "px",
        rotate: interpolate(time, [0.08, 0.7], [tilt, 0], easeOut) + "deg",
        scale: interpolate(time, [0.08, 0.7], [0.92, 1], easeOut) + focus,
      }}
    >
      {children}
    </Interactive.Div>
  );
}

function VehiclePhoto() {
  return <Img className="film-vehicle" src={staticFile("marketing/dealership-suv.webp")} alt={car} />;
}

function ClickFeedback({ at }: { at: number }) {
  const delta = useSeconds() - at;
  if (delta <= -0.55 || delta >= 0.43) return null;

  return (
    <div className="film-click" aria-hidden="true">
      <div
        className="film-pointer"
        style={{
          opacity: interpolate(delta, [-0.55, -0.42, 0.29, 0.43], [0, 1, 1, 0], clamp),
          translate: interpolate(delta, [-0.55, 0], ["52px 37px", "0px 0px"], easeOut),
          scale: interpolate(delta, [0, 0.06, 0.13], [1, 0.88, 1], clamp),
        }}
      />
      {delta >= 0 && (
        <div
          className="film-click-ring"
          style={{
            opacity: interpolate(delta, [0, 0.4], [0.8, 0], clamp),
            scale: interpolate(delta, [0, 0.4], [0.7, 2.5], easeOut),
          }}
        />
      )}
    </div>
  );
}

function Action({ label, confirmed, at }: { label: string; confirmed?: string; at: number }) {
  const time = useSeconds();
  return (
    <div className="film-action">
      {confirmed && time >= at ? <span>✓ {confirmed}</span> : <><span>{label}</span><span>↗</span></>}
      <ClickFeedback at={at} />
    </div>
  );
}

function Campaign() {
  return (
    <Canvas surface="light">
      <Reveal name="Campaign title" at={0.05} className="film-campaign-title">
        <div className="film-kicker">Employee view · Campaigns</div>
        <h2>Put your stock <mark>in front of buyers.</mark></h2>
      </Reveal>
      <ProductWindow name="Campaign approval window" className="film-campaign-window" tilt={-4} focusAt={2.65}>
        <div className="film-window-bar"><span>Campaign preview</span><span>Facebook + Instagram</span></div>
        <div className="film-campaign-body">
          <VehiclePhoto />
          <div className="film-campaign-details">
            <div className="film-kicker">Video creative</div>
            <strong>{car}</strong>
            <span className="film-budget"><b>R{numberFormat.format(adSpend)}</b> media budget</span>
            <Action label="Approve creative" confirmed="Creative approved" at={2.65} />
          </div>
        </div>
      </ProductWindow>
    </Canvas>
  );
}

function Buyer() {
  const time = useSeconds();
  const opened = time >= 2.03;

  return (
    <Canvas>
      <div className="film-buyer-title">
        <Reveal name="Buyer perspective" at={0.03} className="film-kicker">Buyer view · Instagram</Reveal>
        <Reveal name="Ad click title" at={0.14} className="film-heading">
          <h2>They tap<br /><mark>the ad.</mark></h2>
        </Reveal>
        <Reveal name="Enquiry outcome" at={3.82} className="film-small-result">✓ Enquiry sent</Reveal>
      </div>
      <ProductWindow name="Sponsored post and enquiry form" className="film-phone" tilt={5} focusAt={2.03}>
        <div className="film-window-bar"><b>{opened ? "Vehicle enquiry" : "Sponsored post"}</b></div>
        <VehiclePhoto />
        <div className="film-phone-body">
          {opened ? (
            <Reveal name="Vehicle enquiry form" at={2.03} className="film-phone-content">
              <strong>Book a test drive</strong>
              <div className="film-field">Naledi M. <span>✓</span></div>
              <Action label="Send enquiry" confirmed="Enquiry sent" at={3.8} />
            </Reveal>
          ) : (
            <div className="film-phone-content">
              <strong>{car}</strong>
              <p>Come take it for a drive.</p>
              <Action label="Book a test drive" at={1.85} />
            </div>
          )}
        </div>
      </ProductWindow>
    </Canvas>
  );
}

function Crm() {
  const time = useSeconds();
  return (
    <Canvas>
      <Reveal name="CRM title" at={0.04} className="film-centered-title">
        <div className="film-kicker">Employee view · CRM</div>
        <h2>The lead lands <mark>in your CRM.</mark></h2>
      </Reveal>
      <div className="film-crm-flow">
        <Reveal name="Instagram source" at={0.35} className="film-source">
          <span className="film-status-dot" />
          <div><strong>Instagram ad</strong><span>New enquiry</span></div>
        </Reveal>
        <div className="film-flow-line" aria-hidden="true">
          <span style={{ scale: interpolate(time, [0.52, 0.91], [0, 1], easeOut) + " 1" }} />
        </div>
        <Reveal name="Lead card" at={0.84} className="film-window film-lead">
          <div className="film-lead-person">
            <div className="film-avatar">NM</div>
            <div><strong>Naledi M.</strong><p>{car}</p></div>
            <span className="film-lead-id">#048</span>
          </div>
          <Action label="Assign to Ayanda" confirmed="Assigned to Ayanda" at={2.65} />
        </Reveal>
      </div>
    </Canvas>
  );
}

function WhatsApp() {
  return (
    <Canvas surface="light">
      <Reveal name="WhatsApp title" at={0.06} className="film-centered-title">
        <div className="film-kicker">Employee view · Automation</div>
        <h2>Follow up on <mark>WhatsApp.</mark></h2>
      </Reveal>
      <ProductWindow name="WhatsApp thread" className="film-wa-window" tilt={-2}>
        <div className="film-window-bar"><b>WhatsApp automation</b><span>New lead trigger</span></div>
        <div className="film-thread">
          <Reveal name="Automated message" at={0.85} className="film-message film-message--sent">
            Hi Naledi! Does Saturday at 10:30 work for your test drive?
          </Reveal>
          <Reveal name="Buyer reply" at={2.35} className="film-message film-message--reply">
            Yes, that works. Thanks!
          </Reveal>
          <Reveal name="Booking confirmed" at={3.45} className="film-booked">
            <strong>✓ Test drive booked</strong><span>Saturday · 10:30</span>
          </Reveal>
        </div>
      </ProductWindow>
    </Canvas>
  );
}

function Sms() {
  return (
    <Canvas surface="pine">
      <div className="film-sms-title">
        <Reveal name="SMS perspective" at={0.05} className="film-kicker">Employee view · SMS</Reveal>
        <Reveal name="SMS title" at={0.18} className="film-heading">
          <h2>A reminder<br /><mark>goes out.</mark></h2>
        </Reveal>
        <Reveal name="Reminder timing" at={1.35} className="film-sms-timing">2 hours before the test drive</Reveal>
      </div>
      <ProductWindow name="SMS reminder and delivery status" className="film-sms-window" tilt={-4}>
        <div className="film-window-bar"><b>SMS reminder</b><span>To Naledi</span></div>
        <p>Hi Naledi! Your Corolla Cross test drive is today at 10:30.</p>
        <Reveal name="SMS delivered" at={2.05} className="film-sms-delivered"><b>✓ Delivered</b><span>08:30</span></Reveal>
      </ProductWindow>
    </Canvas>
  );
}

function Metric({ label, value, at, currency = false, highlight = false }: {
  label: string;
  value: number;
  at: number;
  currency?: boolean;
  highlight?: boolean;
}) {
  const time = useSeconds();
  const count = Math.round(interpolate(time, [at, at + 0.48], [0, value], easeOut));
  return (
    <Reveal name={label} at={at} className={"film-metric" + (highlight ? " film-metric--highlight" : "")}>
      <strong>{currency ? "R" : ""}{numberFormat.format(count)}</strong>
      <span>{label}</span>
    </Reveal>
  );
}

function Reporting() {
  const time = useSeconds();
  return (
    <Canvas>
      <Reveal name="Reporting title" at={0.05} className="film-report-title">
        <div className="film-kicker">Employee view · Sample data</div>
        <h2>See what <mark>the ad did.</mark></h2>
      </Reveal>
      <div className="film-metrics">
        <Metric label="Ad spend" value={adSpend} currency at={0.38} />
        <Metric label="Ad clicks" value={640} at={0.53} />
        <Metric label="Enquiries" value={48} at={0.68} />
        <Metric label="Test drives booked" value={12} at={0.83} highlight />
      </div>
      {time < 0.24 && (
        <AbsoluteFill
          aria-hidden="true"
          style={{
            background: "var(--lime)",
            translate: interpolate(time, [0, 0.24], ["0% 0%", "100% 0%"], easeOut),
          }}
        />
      )}
    </Canvas>
  );
}

export function DealershipWalkthrough() {
  const { fps, durationInFrames } = useVideoConfig();
  const loopFrames = Math.round(0.34 * fps);

  return (
    <AbsoluteFill className="walkthrough" style={{ fontFamily: fontFamily + ", Arial, sans-serif" }}>
      <Sequence name="Opening titles" from={0} durationInFrames={2.5 * fps}><Intro /></Sequence>
      <Sequence name="Approve the campaign" from={2.5 * fps} durationInFrames={4.5 * fps}><Campaign /></Sequence>
      <Sequence name="Buyer taps the ad and sends an enquiry" from={7 * fps} durationInFrames={5 * fps}><Buyer /></Sequence>
      <Sequence name="CRM lead assignment" from={12 * fps} durationInFrames={4.5 * fps}><Crm /></Sequence>
      <Sequence name="WhatsApp follow-up" from={16.5 * fps} durationInFrames={5 * fps}><WhatsApp /></Sequence>
      <Sequence name="SMS reminder" from={21.5 * fps} durationInFrames={4 * fps}><Sms /></Sequence>
      <Sequence name="Sample campaign results" from={25.5 * fps} durationInFrames={4.5 * fps}><Reporting /></Sequence>
      <Sequence name="Return to opening" from={durationInFrames - loopFrames} durationInFrames={loopFrames}><Intro returnToOpening /></Sequence>
    </AbsoluteFill>
  );
}
