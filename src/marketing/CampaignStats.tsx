import { useEffect, useRef } from "react";

// These figures come from the homepage walkthrough's sample campaign report.
const stats = [
  { label: "Ad clicks", value: 640 },
  { label: "Enquiries", value: 48 },
  { label: "Test drives booked", value: 12 },
];

const durationMs = 1200;

export function CampaignStats() {
  const listRef = useRef<HTMLDListElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof IntersectionObserver === "undefined") return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) return;

    const counters = Array.from(list.querySelectorAll<HTMLElement>("[data-count-up]"), (element) => ({
      element,
      value: Number(element.dataset.countUp),
    }));
    let frame = 0;
    let startedAt: number | undefined;

    function update(progress: number) {
      for (const { element, value } of counters) {
        element.textContent = String(Math.round(value * progress));
      }
    }

    function animate(time: number) {
      startedAt ??= time;
      const elapsed = Math.min((time - startedAt) / durationMs, 1);
      update(1 - (1 - elapsed) ** 3);
      if (elapsed < 1) frame = requestAnimationFrame(animate);
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting || reducedMotion.matches) return;

      observer.disconnect();
      frame = requestAnimationFrame(animate);
    });

    function showFinalForReducedMotion() {
      if (!reducedMotion.matches) return;

      observer.disconnect();
      cancelAnimationFrame(frame);
      update(1);
    }

    update(0);
    observer.observe(list);
    reducedMotion.addEventListener("change", showFinalForReducedMotion);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      reducedMotion.removeEventListener("change", showFinalForReducedMotion);
    };
  }, []);

  return (
    <section className="marketing-campaign-stats" aria-labelledby="campaign-stats-title">
      <h3 id="campaign-stats-title">Sample campaign results</h3>
      <dl ref={listRef}>
        {stats.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              <span className="marketing-stat-final">{value}</span>
              <span aria-hidden="true" data-count-up={value}>{value}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
