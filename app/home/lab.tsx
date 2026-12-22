"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CalendarDays, Check, Lock, Mail, Phone, RotateCcw, Star, UserRound, Wifi } from "lucide-react";

// Each printed object opens a different page. Venue names and people are
// examples that show what a customer sees after a tap.
const objects = [
  {
    id: "keychain",
    label: "Loyalty keychain",
    hint: "Each tap adds a stamp",
    photo: "/product-keychain.webp",
    url: "ccmakers.com.au/pass/7KQ2",
  },
  {
    id: "coaster",
    label: "Menu coaster",
    hint: "Opens tonight’s tap list",
    photo: "/product-coaster.webp",
    url: "harbourtaphouse.com.au/taps",
  },
  {
    id: "stand",
    label: "Review stand",
    hint: "Goes straight to your review page",
    photo: "/product-stand.webp",
    url: "g.page/r/willow-stone/review",
  },
  {
    id: "cards",
    label: "Contact card",
    hint: "Saves your details in one tap",
    photo: "/product-cards.webp",
    url: "ccmakers.com.au/c/alex-morgan",
  },
] as const;
type Id = (typeof objects)[number]["id"];
const goal = 6;

function Screen({ id, stamps }: { id: Id; stamps: number }) {
  if (id === "keychain")
    return (
      <div className="hScreen">
        <div className="hScreenHero" style={{ backgroundImage: "url(/home/loyalty.webp)" }}>
          <span className="hPill">Pass #7KQ2</span>
          <b>Harbour Bakehouse</b>
          <small>Loyalty pass · Sam</small>
        </div>
        <div className={"hGoal" + (stamps >= goal ? " is-done" : "")}>
          <span>
            <small>{stamps >= goal ? "Reward unlocked" : "Reward goal"}</small>
            <b>{stamps >= goal ? "Your next coffee is on us" : goal + " coffees → 1 on us"}</b>
          </span>
          <strong>
            {Math.min(stamps, goal)}/{goal}
          </strong>
        </div>
        <div className="hStamps">
          {Array.from({ length: goal }, (_, i) => (
            <span key={i} className={i < stamps ? "is-on" : ""}>
              {i < stamps ? <Check /> : i + 1}
            </span>
          ))}
        </div>
        <p className="hFine">No email · No password · Verified at the counter</p>
      </div>
    );
  if (id === "coaster")
    return (
      <div className="hScreen">
        <div className="hScreenHero" style={{ backgroundImage: "url(/home/brewery.webp)" }}>
          <span className="hPill">On tap tonight</span>
          <b>Harbour Tap House</b>
          <small>Tap list · Updated 5 pm</small>
        </div>
        <ul className="hMenu">
          {[
            ["Hop Harbour Pale", "4.6% · Citrus, pine", "New"],
            ["Sandstone Lager", "4.2% · Crisp, dry", ""],
            ["Night Market Stout", "5.8% · Cocoa, coffee", ""],
            ["Seasonal Sour", "4.0% · Plum, lime", "Limited"],
          ].map(([name, detail, tag], i) => (
            <li key={name} style={{ "--i": i } as CSSProperties}>
              <span>
                <b>{name}</b>
                <small>{detail}</small>
              </span>
              {tag && <em>{tag}</em>}
            </li>
          ))}
        </ul>
      </div>
    );
  if (id === "stand")
    return (
      <div className="hScreen hReview">
        <div className="hPlace">
          <img src="/home/reception.webp" alt="" />
          <span>
            <b>Willow &amp; Stone Spa</b>
            <small>4.9 ★ · 128 reviews · Adelaide SA</small>
          </span>
        </div>
        <div className="hRate">
          <span className="hStars" aria-label="Five stars">
            {Array.from({ length: 5 }, (_, i) => (
              <Star key={i} style={{ "--i": i } as CSSProperties} />
            ))}
          </span>
          <small>Tap a star to rate your visit</small>
        </div>
        <div className="hField">Share details of your experience…</div>
        <span className="hPost">Post review</span>
      </div>
    );
  return (
    <div className="hScreen hContact">
      <span className="hAvatar">AM</span>
      <b>Alex Morgan</b>
      <small>Studio lead · Willow &amp; Stone</small>
      <span className="hSave">
        <UserRound />
        Save contact
      </span>
      <div className="hActions">
        <span>
          <Phone />
          Call
        </span>
        <span>
          <Mail />
          Email
        </span>
        <span>
          <CalendarDays />
          Book
        </span>
      </div>
      <p className="hFine">Card number AM-0042 · Reprogrammable</p>
    </div>
  );
}

export function Lab() {
  const [current, setCurrent] = useState<Id>("keychain"),
    [stamps, setStamps] = useState(3),
    [tapping, setTapping] = useState(0),
    [toast, setToast] = useState(0),
    [auto, setAuto] = useState(true);
  const box = useRef<HTMLDivElement>(null),
    phone = useRef<HTMLDivElement>(null),
    timers = useRef<number[]>([]);
  const item = objects.find((o) => o.id === current)!;
  function later(fn: () => void, ms: number) {
    timers.current.push(window.setTimeout(fn, ms));
  }
  // A tap: the wave leaves the object, the phone reads it, then the page opens.
  function tap(id: Id) {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setTapping((n) => n + 1);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // The phone dips towards the object and settles back as it reads the chip.
      phone.current?.animate(
        [
          { transform: "translate3d(0,0,0) rotate(0)" },
          { transform: "translate3d(-10px,6px,0) rotate(-2.2deg)", offset: 0.35 },
          { transform: "translate3d(0,0,0) rotate(0)" },
        ],
        { duration: 620, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      );
      box.current
        ?.querySelector(".hObjectGrid [aria-pressed='true'] .hObjectPhoto")
        ?.animate(
          [{ transform: "scale(1)" }, { transform: "scale(0.94)", offset: 0.3 }, { transform: "scale(1)" }],
          { duration: 520, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" },
        );
    }
    later(() => {
      setCurrent(id);
      setToast((n) => n + 1);
      if (id === "keychain") setStamps((n) => (n >= goal ? 1 : n + 1));
    }, 360);
  }
  function choose(id: Id) {
    setAuto(false);
    tap(id);
  }
  // Until the visitor takes over, walk through the objects while the lab is on screen.
  // With reduced motion the screens only crossfade.
  useEffect(() => {
    if (!auto) return;
    let visible = false,
      step = 0;
    const watch = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.35 });
    if (box.current) watch.observe(box.current);
    const clock = window.setInterval(() => {
      if (!visible || document.hidden) return;
      step = (step + 1) % objects.length;
      tap(objects[step].id);
    }, 3800);
    return () => {
      watch.disconnect();
      clearInterval(clock);
    };
    // tap only uses state setters and refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  // On phones the objects sit in a swipeable strip: keep the chosen one in view
  // without moving the page.
  useEffect(() => {
    const strip = box.current?.querySelector<HTMLElement>(".hObjectGrid"),
      chosen = strip?.querySelector<HTMLElement>("[aria-pressed='true']");
    if (!strip || !chosen || strip.scrollWidth <= strip.clientWidth) return;
    const left =
      strip.scrollLeft +
      chosen.getBoundingClientRect().left -
      strip.getBoundingClientRect().left -
      (strip.clientWidth - chosen.offsetWidth) / 2;
    strip.scrollTo({ left, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [current]);
  return (
    <div className="hLabGrid" ref={box}>
      <div className="hObjects" data-reveal>
        <div className="hObjectGrid" role="group" aria-label="Choose an object to tap">
          {objects.map((o) => (
            <button
              key={o.id}
              aria-pressed={o.id === current}
              onClick={() => choose(o.id)}
            >
              <span className="hObjectPhoto">
                <img src={o.photo} alt="" width="160" height="120" />
                {o.id === current && <span className="hWave" key={tapping} aria-hidden="true" />}
              </span>
              <span>
                <b>{o.label}</b>
                <small>{o.hint}</small>
              </span>
            </button>
          ))}
        </div>
        <div className="hLabBar">
          <button className="hBtn primary" onClick={() => choose(current)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 8.5a5 5 0 0 1 0 7M9.5 6a8.5 8.5 0 0 1 0 12M13 3.5a12 12 0 0 1 0 17" />
            </svg>
            Tap again
          </button>
          {current === "keychain" && (
            <button
              className="hBtn ghostDark"
              onClick={() => {
                setAuto(false);
                setStamps(0);
              }}
            >
              <RotateCcw />
              Reset stamps
            </button>
          )}
          <span className="hLabNote">{auto ? "Demo running · choose any object" : "Your demo"}</span>
        </div>
      </div>
      <div className="hPhoneWrap" data-reveal style={{ "--d": "120ms" } as CSSProperties}>
        <div className="hPhone" ref={phone}>
          <div className="hNotch" />
          <div className="hStatus">
            <span>9:41</span>
            <Wifi aria-hidden="true" />
          </div>
          {toast > 0 && (
            <div className="hSystem" key={toast} role="status">
              <span className="hSystemIcon" aria-hidden="true" />
              <span>
                <b>NFC tag read</b>
                <small>Open {item.url.split("/")[0]}</small>
              </span>
            </div>
          )}
          <div className="hScreenWrap" aria-live="polite" aria-label={item.label + " preview"}>
            <div className="hScreenIn" key={current}>
              <Screen id={current} stamps={stamps} />
            </div>
          </div>
          <div className="hUrl">
            <Lock aria-hidden="true" />
            {item.url}
          </div>
        </div>
      </div>
    </div>
  );
}
