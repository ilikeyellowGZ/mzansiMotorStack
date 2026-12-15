import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import "./promo-video.css";

const compactQuery = "(max-width: 760px) and (orientation: portrait)";

export function PromoVideo() {
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const backdropRef = useRef<HTMLCanvasElement>(null);
  const playbackPreference = useRef<boolean | null>(null);
  const resumeAt = useRef(0);
  const [isCompact, setIsCompact] = useState(() => window.matchMedia(compactQuery).matches);
  const promo = isCompact ? "/marketing/hero-mobile" : "/marketing/hero-desktop";
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    const video = videoRef.current;
    if (!track || !stage || !video) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const compact = window.matchMedia(compactQuery);
    const playbackThreshold = 0.25;
    let inView = false;
    let animationFrame = 0;
    let previousProgress = -1;

    const updatePlayback = () => {
      if (inView && (playbackPreference.current ?? !reducedMotion.matches)) {
        // The play button is available if the browser blocks autoplay.
        void video.play().catch(() => {});
      } else {
        video.pause();
      }
    };

    const updateProgress = () => {
      animationFrame = 0;
      if (reducedMotion.matches) return;
      const bounds = track.getBoundingClientRect();
      const stageHeight = stage.clientHeight;
      // Start on approach and reach full size before the sticky stage ends.
      const entrance = stageHeight * 0.42;
      const expansion = entrance + (bounds.height - stageHeight) * 0.65;
      const progress = Math.min(1, Math.max(0, (entrance - bounds.top) / expansion));

      if (progress !== previousProgress) {
        stage.style.setProperty("--promo-progress", String(progress));
        previousProgress = progress;
      }
    };

    const scheduleProgress = () => {
      if (!animationFrame) animationFrame = requestAnimationFrame(updateProgress);
    };

    const layoutChanged = () => {
      // A second resize can happen before the new cut has loaded.
      if (video.readyState >= HTMLMediaElement.HAVE_METADATA) resumeAt.current = video.currentTime;
      setStarted(false);
      setIsCompact(compact.matches);
    };

    const motionChanged = () => {
      if (reducedMotion.matches) {
        window.removeEventListener("scroll", scheduleProgress);
        size.disconnect();
      } else {
        window.addEventListener("scroll", scheduleProgress, { passive: true });
        size.observe(track);
      }
      scheduleProgress();
      updatePlayback();
    };

    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= playbackThreshold;
      updatePlayback();
    }, { threshold: playbackThreshold });
    const size = new ResizeObserver(scheduleProgress);
    visibility.observe(video);
    compact.addEventListener("change", layoutChanged);
    reducedMotion.addEventListener("change", motionChanged);
    motionChanged();

    return () => {
      cancelAnimationFrame(animationFrame);
      window.removeEventListener("scroll", scheduleProgress);
      compact.removeEventListener("change", layoutChanged);
      reducedMotion.removeEventListener("change", motionChanged);
      visibility.disconnect();
      size.disconnect();
    };
  }, [isCompact]);

  useEffect(() => {
    const video = videoRef.current;
    const backdrop = backdropRef.current;
    const context = backdrop?.getContext("2d");
    if (!video || !backdrop || !context || !video.requestVideoFrameCallback) return;

    const staticFrame = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame: number | undefined;
    let lastPaint = -Infinity;
    const paintBackdrop = (now: number) => {
      // Fill the space around the uncropped video with a small sample of the frame.
      if (now - lastPaint >= 100 || video.paused) {
        context.drawImage(video, 0, 0, backdrop.width, backdrop.height);
        lastPaint = now;
      }
      frame = video.requestVideoFrameCallback(paintBackdrop);
    };
    const updateBackdrop = () => {
      if (frame !== undefined) video.cancelVideoFrameCallback(frame);
      frame = staticFrame.matches ? undefined : video.requestVideoFrameCallback(paintBackdrop);
    };
    updateBackdrop();
    staticFrame.addEventListener("change", updateBackdrop);
    return () => {
      staticFrame.removeEventListener("change", updateBackdrop);
      if (frame !== undefined) video.cancelVideoFrameCallback(frame);
    };
  }, []);

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;

    playbackPreference.current = video.paused;
    if (video.paused) {
      void video.play().catch(() => {});
    } else {
      video.pause();
    }
  }

  return (
    <div className="marketing-promo" data-compact={isCompact} ref={trackRef}>
      <div className="marketing-promo-stage" ref={stageRef}>
        <div className={`marketing-promo-frame${started ? " has-started" : ""}`}>
          <div className="marketing-promo-media">
            <canvas
              ref={backdropRef}
              className="marketing-promo-backdrop"
              width={isCompact ? 24 : 48}
              height={isCompact ? 30 : 27}
              aria-hidden="true"
            />
            <video
              ref={videoRef}
              id="marketing-promo-video"
              className="marketing-promo-video"
              aria-label="MzansiMotorStack promo"
              width={isCompact ? 864 : 1920}
              height={1080}
              src={`${promo}.mp4`}
              poster={`${promo}.jpg`}
              preload="none"
              loop
              muted={muted}
              playsInline
              onLoadedMetadata={event => {
                if (resumeAt.current) event.currentTarget.currentTime = resumeAt.current;
                resumeAt.current = 0;
              }}
              onEmptied={() => setPlaying(false)}
              onPlaying={() => { setStarted(true); setPlaying(true); }}
              onPause={() => setPlaying(false)}
            >
              <a href={`${promo}.mp4`}>Download the MzansiMotorStack promo</a>
            </video>
          </div>
          <div className="marketing-promo-controls">
            <button
              type="button"
              aria-controls="marketing-promo-video"
              aria-label={playing ? "Pause promo" : "Play promo"}
              onClick={togglePlayback}
            >
              {playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
              <span className="promo-caption">Watch the promo <span>0:32</span></span>
            </button>
            <button
              type="button"
              aria-controls="marketing-promo-video"
              aria-label={muted ? "Unmute promo" : "Mute promo"}
              onClick={() => setMuted(value => !value)}
            >
              {muted ? <VolumeX size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
