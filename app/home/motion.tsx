"use client";
import { useEffect, useRef } from "react";

// Page-wide motion for the home page: a reading-progress bar, a header that
// settles once the page scrolls, and reveals for every [data-reveal] block.
// Without JavaScript everything stays visible; the hidden start state only
// applies once `.motion` is on the root.
export function Motion() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".home");
    if (!root) return;
    root.classList.add("motion");
    const header = root.querySelector<HTMLElement>("[data-header]");
    let frame = 0;
    const paint = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.current?.style.setProperty("--progress", String(max > 0 ? scrollY / max : 0));
      header?.toggleAttribute("data-scrolled", scrollY > 8);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    paint();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    const seen = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            seen.unobserve(entry.target);
          }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    root.querySelectorAll("[data-reveal]").forEach((el) => seen.observe(el));
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
      seen.disconnect();
      root.classList.remove("motion");
    };
  }, []);
  return <div className="hProgress" ref={bar} aria-hidden="true" />;
}
