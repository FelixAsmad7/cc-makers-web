"use client";
import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

// Four venues, one tap each. `spot` marks where the phone meets the object,
// as a percentage of the photo, for the NFC pulse.
const chapters = [
  {
    src: "/home/brewery.webp",
    tab: "Brewery",
    kicker: "Hop coaster tree · Craft brewery",
    title: "Tonight’s tap list opens",
    note: "Custom hop shape in brewery colours",
    spot: [48.6, 71],
    alt: "Friends at a brewery tapping a phone near a hop-shaped stack of green NFC coasters",
  },
  {
    src: "/home/reception.webp",
    tab: "Spa reception",
    kicker: "Reception arch · Wellness studio",
    title: "Bookings open at the counter",
    note: "Terracotta arch with NFC and QR",
    spot: [58.8, 60.5],
    alt: "Guest tapping her phone on a terracotta arch stand at a spa reception",
  },
  {
    src: "/home/loyalty.webp",
    tab: "Bakery loyalty",
    kicker: "Sunburst keychain · Local bakery",
    title: "A loyalty stamp is added",
    note: "No app, no sign-up",
    spot: [50.8, 64],
    alt: "Bakery staff tapping a customer’s sunburst keychain with a phone",
  },
  {
    src: "/home/card.webp",
    tab: "Business card",
    kicker: "Smart card · Founders",
    title: "Contact details saved",
    note: "Forest green card with a gold mark",
    spot: [53, 49],
    alt: "Two founders in a sandstone courtyard tapping a green NFC card on a phone",
  },
];

export function Reel() {
  const [active, setActive] = useState(0),
    [paused, setPaused] = useState(false),
    [visible, setVisible] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Stop the clock while the reel is off screen or the tab is hidden.
    const watch = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.2 });
    if (box.current) watch.observe(box.current);
    const hide = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", hide);
    return () => {
      watch.disconnect();
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);
  // With reduced motion the CSS turns the slides into plain crossfades, and the
  // Pause button still stops the clock.
  const running = !paused && visible;
  const next = () => setActive((n) => (n + 1) % chapters.length);
  const chapter = chapters[active];
  return (
    <div className={"hReel" + (running ? "" : " is-paused")} ref={box}>
      <div className="hReelStage" aria-live="polite">
        {chapters.map((c, i) => (
          <figure key={c.src} className={"hSlide" + (i === active ? " is-active" : "")} aria-hidden={i !== active}>
            <img src={c.src} alt={c.alt} width="1200" height="675" loading={i ? "lazy" : "eager"} />
          </figure>
        ))}
        <span
          className="hBeacon"
          key={"beacon" + active}
          style={{ left: chapter.spot[0] + "%", top: chapter.spot[1] + "%" }}
          aria-hidden="true"
        />
        <div className="hReelTop">
          <span className="hChip">
            <i />
            13.56 MHz NFC + QR<span className="hHideSm"> · No app needed</span>
          </span>
          <button
            className="hChip hChipButton"
            onClick={() => setPaused(!paused)}
            aria-label={paused ? "Play the reel" : "Pause the reel"}
          >
            {paused ? <Play /> : <Pause />}
            {paused ? "Play" : "Pause"}
          </button>
        </div>
        <div className="hToast" key={"toast" + active}>
          <span className="hToastIcon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 8.5a5 5 0 0 1 0 7M9.5 6a8.5 8.5 0 0 1 0 12M13 3.5a12 12 0 0 1 0 17" />
            </svg>
          </span>
          <span>
            <small>{chapter.kicker}</small>
            <b>{chapter.title}</b>
            <em>{chapter.note}</em>
          </span>
        </div>
      </div>
      <div className="hChapters" role="group" aria-label="Choose a venue">
        {chapters.map((c, i) => (
          <button
            key={c.src}
            aria-current={i === active}
            onClick={() => setActive(i)}
          >
            <span className="hTrack">
              {i === active && (
                <span
                  className="hFill"
                  key={active}
                  onAnimationEnd={next}
                  style={{ animationPlayState: running ? "running" : "paused" }}
                />
              )}
            </span>
            {c.tab}
          </button>
        ))}
      </div>
    </div>
  );
}
