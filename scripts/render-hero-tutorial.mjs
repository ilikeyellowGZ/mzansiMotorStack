// Run with Node, playwright-core and Chromium installed, and FFmpeg on PATH.
// FFMPEG_PATH and CHROMIUM_PATH can point to local executables.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const publicDir = new URL("../public/", import.meta.url);
const marketingPath = (name) => fileURLToPath(new URL(`marketing/${name}`, publicDir));
const width = 960;
const height = 600;
const fps = 24;
const duration = 30;
const ffmpeg = process.env.FFMPEG_PATH || "ffmpeg";

async function imageSource(path, mimeType) {
  const image = await readFile(new URL(path, publicDir));
  return `data:${mimeType};base64,${image.toString("base64")}`;
}

const [carPhoto, roadMark] = await Promise.all([
  imageSource("marketing/dealership-suv.webp", "image/webp"),
  imageSource("brand/mzansi-road-mark.png", "image/png"),
]);

const scenes = [
  {
    role: "Employee view · Campaigns",
    title: "Approve a car ad",
    content: `<div class="card split">
      <div class="photo"><img src="${carPhoto}" alt=""><strong>Toyota Corolla Cross</strong></div>
      <div class="panel">
        <span class="eyebrow">Facebook &amp; Instagram</span>
        <strong class="large">Video creative</strong>
        <span class="muted">AI-assisted production</span>
        <div class="budget"><strong>R3,000</strong><span>Media budget</span></div>
        <div class="action" data-click="approve">
          <span data-until="2.4">Approve creative <b>↗</b></span>
          <span data-from="2.4">✓ Creative approved</span>
        </div>
      </div>
    </div>`,
    clicks: [{ target: "approve", at: 2.4 }],
  },
  {
    role: "Buyer view · Instagram",
    title: "A buyer taps the ad",
    content: `<div class="card split">
      <div class="photo"><img src="${carPhoto}" alt=""><strong>Toyota Corolla Cross</strong></div>
      <div class="panel">
        <div class="buyer-state" data-until="2">
          <span class="eyebrow">Sponsored post</span>
          <strong class="large">Take it for a drive</strong>
          <span class="muted">See the Corolla Cross in person.</span>
          <div class="action" data-click="open-ad"><span>Book a test drive <b>↗</b></span></div>
        </div>
        <div class="buyer-state" data-from="2">
          <span class="eyebrow">Vehicle enquiry</span>
          <strong class="large">Book a test drive</strong>
          <span class="field">Naledi M. <b>✓</b></span>
          <div class="action" data-click="send-enquiry">
            <span data-until="3.7">Send enquiry <b>↗</b></span>
            <span data-from="3.7">✓ Enquiry sent</span>
          </div>
        </div>
      </div>
    </div>`,
    clicks: [{ target: "open-ad", at: 2 }, { target: "send-enquiry", at: 3.7 }],
  },
  {
    role: "Employee view · CRM",
    title: "A new lead lands in your CRM",
    content: `<div class="card lead">
      <div class="lead-top"><span class="pill">New enquiry</span><span class="eyebrow">Lead #048</span></div>
      <div class="lead-person">
        <span class="avatar">NM</span>
        <div><strong class="large">Naledi M.</strong><span class="muted">Toyota Corolla Cross</span></div>
      </div>
      <div class="lead-bottom">
        <div><span class="muted">Lead source</span><strong>Instagram ad</strong></div>
        <div class="action" data-click="assign">
          <span data-until="2.3">Assign to Ayanda <b>↗</b></span>
          <span data-from="2.3">✓ Assigned to Ayanda</span>
        </div>
      </div>
    </div>`,
    clicks: [{ target: "assign", at: 2.3 }],
  },
  {
    role: "Employee view · WhatsApp",
    title: "WhatsApp follows up",
    content: `<div class="card conversation">
      <div class="lead-top"><strong>WhatsApp automation</strong><span class="pill">New lead trigger</span></div>
      <div class="bubble outbound" data-from="0.45">Hi Naledi! Does Saturday at 10:30 work for your test drive?</div>
      <div class="bubble inbound" data-from="2.4">Yes, that works. Thanks!</div>
      <div class="confirmation" data-from="3.65">✓ Test drive booked <span>Saturday · 10:30</span></div>
    </div>`,
  },
  {
    role: "Employee view · SMS",
    title: "An SMS reminds the buyer",
    content: `<div class="card sms">
      <div class="lead-top"><strong>Test drive reminder</strong><span class="pill">SMS automation</span></div>
      <div class="sms-message">
        <span class="eyebrow">Send 2 hours before the test drive</span>
        <p>Hi Naledi! Your Corolla Cross test drive is today at 10:30.</p>
      </div>
      <div class="confirmation" data-from="1.75">✓ Delivered to Naledi <span>08:30</span></div>
    </div>`,
  },
  {
    role: "Employee view · Reporting",
    title: "See the campaign results",
    content: `<div class="metrics">
      <div class="metric" data-from="0.12"><span>Ad spend</span><strong>R3,000</strong></div>
      <div class="metric" data-from="0.26"><span>Ad clicks</span><strong>640</strong></div>
      <div class="metric" data-from="0.4"><span>Enquiries</span><strong>48</strong></div>
      <div class="metric highlight" data-from="0.54"><span>Test drives booked</span><strong>12</strong></div>
    </div>`,
  },
];

const colors = await readFile(new URL("../src/styles.css", import.meta.url), "utf8");
const tokens = [...colors.matchAll(/^  --(?:ink(?:-soft)?|paper|surface|line|pine|lime|mint|amber): #[\da-f]+;$/gim)];

const composition = `<!doctype html>
  <html lang="en-ZA"><head><meta charset="utf-8">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400..1000&display=swap">
  <style>
    :root { ${tokens.map(([token]) => token).join("\n")} }
    * { box-sizing: border-box; }
    body {
      margin: 0; overflow: hidden;
      font: 26px/1.25 'DM Sans', Arial, sans-serif; color: var(--surface);
      font-variant-numeric: tabular-nums; font-synthesis: none;
      background: radial-gradient(ellipse at 87% 7%, color-mix(in srgb, var(--pine), var(--lime) 16%), transparent 63%),
        repeating-linear-gradient(135deg, transparent 0 14px, #ffffff08 14px 15px), var(--ink);
    }
    .brandbar, .scene { position: absolute; inset-inline: 48px; }
    .brandbar {
      top: 29px; display: flex; align-items: center; justify-content: space-between;
      padding-bottom: 17px; border-bottom: 1px solid #ffffff30;
    }
    .brand { display: flex; align-items: center; gap: 12px; font-weight: 720; font-size: 25px; }
    .brand img { width: 40px; height: 40px; padding: 5px; border-radius: 10px; background: var(--surface); object-fit: contain; }
    .sample { border: 1px solid #ffffff52; border-radius: 40px; padding: 5px 14px; font-size: 21px; color: var(--mint); }
    .scene { top: 106px; }
    .role { color: var(--lime); font-size: 23px; font-weight: 680; }
    h1 { margin: 3px 0 20px; font-size: 53px; line-height: 1.04; letter-spacing: -0.065em; }
    .card, .metric {
      color: var(--ink); background: var(--surface); border-radius: 24px;
      box-shadow: 0 14px 40px #0004, 0 0 0 1px #ffffff1c;
    }
    .card { height: 306px; padding: 24px; }
    .split { display: grid; grid-template-columns: 1.08fr 1fr; gap: 28px; padding: 16px; }
    .photo { position: relative; min-width: 0; overflow: hidden; border-radius: 13px; background: var(--pine); }
    .photo img { display: block; width: 100%; height: 100%; object-fit: cover; }
    .photo strong {
      position: absolute; inset: auto 0 0; padding: 25px 16px 12px;
      background: linear-gradient(transparent, #18211ef0); color: var(--surface); font-size: 25px;
    }
    .panel { display: grid; align-content: start; gap: 6px; padding: 9px 12px 0 0; }
    .eyebrow, .muted { color: var(--ink-soft); font-size: 23px; }
    .eyebrow { font-weight: 680; }
    .large { font-size: 39px; line-height: 1.06; font-weight: 760; letter-spacing: -0.045em; }
    .budget { display: flex; align-items: baseline; gap: 12px; margin: 5px 0 3px; font-size: 23px; }
    .budget strong { font-size: 32px; }
    .action { position: relative; min-height: 53px; border-radius: 13px; background: var(--lime); color: var(--ink); font-size: 25px; font-weight: 750; }
    .action span { position: absolute; inset: 0; display: flex; align-items: center; justify-content: space-between; padding-inline: 15px; }
    .buyer-state { grid-area: 1 / 1; display: grid; align-content: start; gap: 13px; }
    .buyer-state .action { margin-top: 6px; }
    .field { display: flex; justify-content: space-between; background: var(--paper); border: 1px solid var(--line); border-radius: 12px; padding: 9px 14px; }
    .field b { color: var(--pine); }
    .lead-top, .lead-bottom { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
    .pill { background: var(--mint); color: var(--pine); border-radius: 40px; padding: 4px 14px; font-size: 23px; font-weight: 720; }
    .lead-person { display: flex; align-items: center; gap: 18px; margin-block: 20px; }
    .lead-person .muted, .lead-bottom strong { display: block; }
    .avatar { display: grid; place-items: center; width: 74px; height: 74px; border-radius: 50%; font-weight: 760; background: var(--amber); }
    .lead-bottom { border-top: 1px solid var(--line); padding-top: 16px; }
    .lead-bottom .action { width: 320px; }
    .conversation, .sms { display: grid; align-content: start; gap: 12px; }
    .conversation .lead-top, .sms .lead-top { padding-bottom: 10px; border-bottom: 1px solid var(--line); }
    .bubble { width: fit-content; padding: 10px 16px; border-radius: 16px; }
    .outbound { max-width: 620px; background: var(--mint); border-bottom-left-radius: 4px; }
    .inbound { justify-self: end; background: var(--paper); border-bottom-right-radius: 4px; }
    .confirmation { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; color: var(--pine); font-size: 24px; font-weight: 750; }
    .confirmation span { color: var(--ink-soft); font-size: 23px; font-weight: 550; }
    .sms-message { background: var(--paper); border-radius: 16px; padding: 16px 18px; }
    .sms-message p { margin: 10px 0 0; font-size: 32px; line-height: 1.16; }
    .sms .confirmation { margin-top: 6px; }
    .metrics { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 145px 145px; gap: 16px; }
    .metric { display: grid; align-content: center; padding: 18px 24px; }
    .metric span { font-size: 26px; font-weight: 670; color: var(--pine); }
    .metric strong { font-size: 64px; line-height: 1.03; letter-spacing: -0.065em; }
    .highlight { background: var(--lime); }
    .progress { position: absolute; inset: auto 48px 46px; display: flex; gap: 7px; }
    .progress-track { flex: 1; height: 4px; overflow: hidden; border-radius: 8px; background: #ffffff33; }
    .progress-track span { display: block; height: 100%; background: var(--lime); transform-origin: left; }
    .pointer { position: absolute; top: 0; left: 0; width: 25px; height: 32px; filter: drop-shadow(0 2px 3px #000a); z-index: 2; }
    .pointer::before, .pointer::after { content: ''; position: absolute; inset: 0; clip-path: polygon(0 0, 100% 66%, 57% 69%, 72% 93%, 54% 100%, 36% 74%, 5% 91%); background: var(--surface); }
    .pointer::after { inset: 3px; background: var(--ink); }
    .click-ring { position: absolute; top: -15px; left: -15px; width: 30px; height: 30px; border: 3px solid var(--pine); border-radius: 50%; z-index: 1; }
  </style></head>
  <body>
    <div class="brandbar"><span class="brand"><img src="${roadMark}" alt="">MzansiMotorStack</span><span class="sample">Sample data</span></div>
    ${scenes.map(({ role, title, content }) => `<section class="scene"><span class="role">${role}</span><h1>${title}</h1>${content}</section>`).join("")}
    <div class="progress">${scenes.map(() => '<div class="progress-track"><span></span></div>').join("")}</div>
    <div class="click-ring"></div><div class="pointer"></div>
  </body></html>`;

function setupStoryboard({ clicks, chapterLength }) {
  const chapters = [...document.querySelectorAll(".scene")];
  const tracks = [...document.querySelectorAll(".progress-track span")];
  const pointer = document.querySelector(".pointer");
  const ring = document.querySelector(".click-ring");
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const easeOut = (value) => 1 - (1 - clamp(value)) ** 3;
  const reveals = chapters.map((chapter) => [...chapter.querySelectorAll("[data-from], [data-until]")]);
  const targets = chapters.map((chapter, index) => clicks[index].map(({ target, at }) => {
    const { left, top, width, height } = chapter.querySelector(`[data-click="${target}"]`).getBoundingClientRect();
    return { at, x: left + width * 0.74, y: top + height * 0.6 };
  }));

  function showChapter(index, seconds, opacity, offset) {
    chapters[index].style.visibility = "visible";
    chapters[index].style.opacity = opacity;
    chapters[index].style.transform = `translateY(${offset}px)`;

    for (const element of reveals[index]) {
      if (element.dataset.until) {
        element.style.opacity = 1 - easeOut((seconds - Number(element.dataset.until)) / 0.18);
      } else {
        const reveal = easeOut((seconds - Number(element.dataset.from)) / 0.28);
        element.style.opacity = reveal;
        element.style.transform = `translateY(${10 * (1 - reveal)}px)`;
      }
    }
  }

  window.drawFrame = (seconds) => {
    const index = Math.floor(seconds / chapterLength);
    const elapsed = seconds % chapterLength;
    const blend = easeOut((elapsed - (chapterLength - 0.4)) / 0.4);
    for (const chapter of chapters) chapter.style.visibility = "hidden";
    showChapter(index, elapsed, 1 - blend, -9 * blend);
    if (blend > 0) showChapter((index + 1) % chapters.length, 0, blend, 16 * (1 - blend));

    tracks.forEach((track, i) => {
      track.style.transform = `scaleX(${clamp((seconds - i * chapterLength) / chapterLength)})`;
    });

    const click = targets[index].find(({ at }) => elapsed > at - 0.75 && elapsed < at + 0.58);
    pointer.style.opacity = 0;
    ring.style.opacity = 0;
    if (!click) return;

    const travel = easeOut((elapsed - click.at + 0.75) / 0.75);
    const press = elapsed - click.at;
    pointer.style.opacity = Math.min(travel * 4, clamp((0.58 - press) / 0.18));
    pointer.style.transform = `translate(${click.x + 54 * (1 - travel)}px, ${click.y + 40 * (1 - travel)}px) scale(${press >= 0 && press < 0.14 ? 0.9 : 1})`;
    const ripple = clamp(press / 0.45);
    ring.style.opacity = press >= 0 ? 1 - ripple : 0;
    ring.style.transform = `translate(${click.x}px, ${click.y}px) scale(${0.78 + ripple * 1.42})`;
  };
}

function encode(args, pipe = false) {
  const process = spawn(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", ...args], {
    stdio: [pipe ? "pipe" : "ignore", "ignore", "inherit"],
  });
  const done = once(process, "exit").then(([code, signal]) => {
    if (code !== 0) throw new Error(`FFmpeg exited with ${signal || code}`);
  });
  return { process, done };
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.setContent(composition, { waitUntil: "domcontentloaded" });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((image) => image.decode()));
  });
  await page.evaluate(setupStoryboard, {
    clicks: scenes.map(({ clicks = [] }) => clicks),
    chapterLength: duration / scenes.length,
  });

  const videoPath = marketingPath("dealership-walkthrough.mp4");
  const job = encode([
    "-f", "image2pipe", "-framerate", String(fps), "-c:v", "mjpeg", "-i", "pipe:0",
    "-an", "-c:v", "libx264", "-preset", "fast", "-crf", "21", "-pix_fmt", "yuv420p",
    "-g", String(fps * 2), "-movflags", "+faststart", videoPath,
  ], true);

  await Promise.all([job.done, (async () => {
    try {
      for (let frame = 0; frame < duration * fps; frame++) {
        await page.evaluate((seconds) => window.drawFrame(seconds), frame / fps);
        const image = await page.screenshot({ type: "jpeg", quality: 94 });
        if (!job.process.stdin.write(image)) await once(job.process.stdin, "drain");
        if (frame % (fps * 5) === 0) console.log(`Rendering second ${frame / fps} of ${duration}`);
      }
    } finally {
      job.process.stdin.end();
    }
  })()]);
  await encode([
    "-i", videoPath, "-frames:v", "1", "-c:v", "libwebp", "-quality", "86",
    marketingPath("dealership-walkthrough-poster.webp"),
  ]).done;
} finally {
  await browser.close();
}
