import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const videoSource = "/marketing/dealership-walkthrough.mp4";

const steps = [
  "The dealership approves video creative for a Toyota Corolla Cross campaign on Facebook and Instagram, with R3,000 in sample ad spend.",
  "Naledi sees the sponsored ad on Instagram, taps Book a test drive, and submits an enquiry from the vehicle page.",
  "The enquiry appears in the CRM as lead #048 with its Instagram source. The dealership assigns it to Ayanda, a sales advisor.",
  "An automated WhatsApp message offers a Saturday test drive at 10:30. Naledi confirms and the enquiry is marked as booked.",
  "An automated SMS reminds Naledi about the test drive two hours before it starts. The advisor sees it was delivered at 08:30.",
  "The sample campaign report shows R3,000 in ad spend, 640 ad clicks, 48 enquiries, and 12 booked test drives.",
];

export function HeroTutorial() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;

      observer.disconnect();
      if (!reducedMotion.matches) {
        // Visitors can start playback if their browser blocks autoplay.
        void video.play().catch(() => {});
      }
    }, { threshold: 0.2 });
    const pauseForReducedMotion = () => {
      if (reducedMotion.matches) video.pause();
    };

    observer.observe(video);
    reducedMotion.addEventListener("change", pauseForReducedMotion);
    return () => {
      observer.disconnect();
      reducedMotion.removeEventListener("change", pauseForReducedMotion);
    };
  }, []);

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      void video.play().catch(() => {});
    } else {
      video.pause();
    }
  }

  return (
    <figure className="marketing-tutorial">
      <video
        ref={videoRef}
        id="marketing-tutorial-video"
        className="marketing-tutorial-video"
        width={960}
        height={600}
        poster="/marketing/dealership-walkthrough-poster.webp"
        preload="none"
        muted
        loop
        playsInline
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        aria-labelledby="marketing-tutorial-title"
        aria-describedby="marketing-tutorial-summary"
      >
        <source src={videoSource} type="video/mp4" />
        <a href={videoSource}>Download the product walkthrough</a>
      </video>
      <figcaption>
        <div className="marketing-tutorial-caption">
          <button
            type="button"
            className="marketing-tutorial-toggle"
            aria-controls="marketing-tutorial-video"
            aria-label={playing ? "Pause walkthrough" : "Play walkthrough"}
            onClick={togglePlayback}
          >
            {playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
          </button>
          <div>
            <strong id="marketing-tutorial-title">From ad click to test drive</strong>
            <span id="marketing-tutorial-summary">30 sec · Silent · Sample data</span>
          </div>
        </div>
        <details className="marketing-tutorial-transcript">
          <summary>Read the walkthrough</summary>
          <ol>{steps.map((step) => <li key={step}>{step}</li>)}</ol>
        </details>
      </figcaption>
    </figure>
  );
}
