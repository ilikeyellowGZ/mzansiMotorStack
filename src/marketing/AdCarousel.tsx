import { ArrowLeft, ArrowRight, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import "./vehicle-carousel.css";

const ads = [
  { id: "dealer-tips-02", title: "Dealer tips", duration: "0:34" },
  { id: "suzuki-fronx", title: "Suzuki Fronx", duration: "0:42" },
  { id: "polo-life", title: "VW Polo Life", duration: "0:27" },
  { id: "audi-s3", title: "Audi S3", duration: "0:25" },
  { id: "quest-subtitled", title: "Toyota Corolla Quest", duration: "0:34" },
  { id: "polo", title: "Volkswagen Polo", duration: "0:34" },
  { id: "bmw-135i", title: "BMW 135i", duration: "0:25" },
  { id: "vw-tiguan", title: "VW Tiguan", duration: "0:34" },
];

export function AdCarousel() {
  const trackRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
    video.focus({ preventScroll: true });
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.4) video.pause();
    }, { threshold: 0.4 });
    observer.observe(video);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [activeId]);

  function move(direction: -1 | 1) {
    const track = trackRef.current;
    if (!track) return;
    // On phones the last slide stops short of the left edge.
    const end = track.scrollWidth - track.clientWidth;
    const stops = Array.from(track.children, slide => Math.min((slide as HTMLElement).offsetLeft, end));
    if (direction < 0) stops.reverse();
    const next = stops.find(left => (left - track.scrollLeft) * direction > 1);
    track.scrollTo({ left: next ?? stops[0] });
  }

  return (
    <section id="car-ads" className="marketing-wrap vehicle-carousel" aria-labelledby="vehicle-title" aria-roledescription="carousel">
      <div className="marketing-section-heading">
        <h2 id="vehicle-title">Car ads and dealer tips.</h2>
        <div className="vehicle-arrows">
          <button type="button" aria-label="Previous video" onClick={() => move(-1)}><ArrowLeft /></button>
          <button type="button" aria-label="Next video" onClick={() => move(1)}><ArrowRight /></button>
        </div>
      </div>
      <div className="vehicle-track" ref={trackRef}>
        {ads.map(({ id, title, duration }, index) => (
          <div className="vehicle-slide" role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${ads.length}`} key={id}>
            {activeId === id ? (
              <video
                ref={videoRef}
                aria-label={title}
                src={`/marketing/vehicle-videos/${id}.mp4`}
                poster={`/marketing/vehicle-videos/${id}.jpg`}
                controls
                playsInline
                autoPlay
              />
            ) : (
              <button type="button" aria-label={`Play ${title}, ${duration}`} onClick={() => setActiveId(id)}>
                <img src={`/marketing/vehicle-videos/${id}.jpg`} loading="lazy" alt="" />
                <span className="vehicle-play"><Play size={22} fill="currentColor" /></span>
                <span className="vehicle-caption"><strong>{title}</strong><span>{duration}</span></span>
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
