"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Box,
  Check,
  Info,
  Layers,
  Menu,
  MessageCircle,
  Minus,
  Plus,
  Square,
  Upload,
  X,
} from "lucide-react";
import { Viewer } from "./viewer";
import {
  bundles,
  catalogue,
  colours,
  colourName,
  defaults,
  photo,
  price,
  startingPrice,
  type BundleId,
  type Settings,
} from "../catalogue";
import { Panels, type Panel } from "../panels";

type Logo = { bitmap: ImageBitmap; file: File };
function Wordmark() {
  return (
    <span className="wordmark">
      <img src="/favicon.svg" width="44" height="37" alt="" />
      C&amp;C Makers
    </span>
  );
}
function Wave() {
  return (
    <svg
      className="nfcMark"
      viewBox="0 0 26 26"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth="2.25"
      aria-hidden="true"
    >
      <path d="M4.8 10.2a4.3 4.3 0 0 1 0 5.6M9 7.8a8 8 0 0 1 0 10.4M13.1 5.5a11.7 11.7 0 0 1 0 15M17.2 3.1a15.46 15.46 0 0 1 0 19.8" />
    </svg>
  );
}
export default function Studio() {
  const [index, setIndex] = useState(0),
    [configs, setConfigs] = useState(() => catalogue.map(defaults));
  const [expanded, setExpanded] = useState(false),
    [night, setNight] = useState(false);
  const [photoOn, setPhoto] = useState(false),
    [menu, setMenu] = useState(false);
  const [bundle, setBundle] = useState<BundleId | null>(null);
  const [panel, setPanel] = useState<Panel>(null),
    [logo, setLogo] = useState<Logo | null>(null);
  const [logoError, setLogoError] = useState(""),
    [editing, setEditing] = useState<string | null>(null);
  const uploader = useRef<HTMLInputElement>(null);
  const item = catalogue[index],
    options = configs[index];
  const estimate = price(item, options, 2);
  function select(i: number) {
    setIndex(i);
    setPanel(null);
    setMenu(false);
    setEditing(null);
    setPhoto(false);
  }
  function change(values: Partial<Settings>) {
    if (!("qty" in values)) setPhoto(false);
    setConfigs((all) => all.map((c, i) => (i === index ? { ...c, ...values } : c)));
  }
  // A bundle travels with the contact panel only: opening any panel without one clears it.
  function open(v: Panel, pack: BundleId | null = null) {
    setPanel(v);
    setBundle(pack);
    setMenu(false);
  }
  function business() {
    open(null);
    setExpanded(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function qty(n: number) {
    return Math.max(1, Math.min(999999, Math.floor(n) || 1));
  }
  useEffect(() => {
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape" && !panel) {
        setExpanded(false);
        setMenu(false);
      }
    }
    window.addEventListener("keydown", esc);
    document.body.classList.toggle("locked", !!panel || expanded);
    return () => {
      window.removeEventListener("keydown", esc);
      document.body.classList.remove("locked");
    };
  }, [panel, expanded]);
  useEffect(() => () => logo?.bitmap.close(), [logo]);
  // Links from the home page: ?product=stand, ?panel=quote|contact|home|bundles|nfc|about, ?bundle=venue.
  // Read after the first paint so the server and browser render the same page first.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const query = new URLSearchParams(window.location.search);
      const at = catalogue.findIndex((c) => c.id === query.get("product"));
      if (at >= 0) setIndex(at);
      const pack = bundles.find((b) => b.id === query.get("bundle"));
      const wanted = query.get("panel");
      if (pack) open("contact", pack.id);
      else if (["quote", "contact", "home", "bundles", "nfc", "about"].includes(wanted ?? ""))
        open(wanted as Panel);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  async function addLogo(file?: File) {
    setLogoError("");
    if (!file) return;
    if (!["image/png", "image/webp", "image/jpeg"].includes(file.type) || file.size > 5242880) {
      setLogoError("Use a PNG, JPEG or WebP up to 5 MB.");
      return;
    }
    try {
      let bitmap = await createImageBitmap(file);
      if (Math.max(bitmap.width, bitmap.height) > 1024) {
        const original = bitmap;
        bitmap = await createImageBitmap(
          original,
          bitmap.width >= bitmap.height ? { resizeWidth: 1024 } : { resizeHeight: 1024 },
        );
        original.close();
      }
      setLogo({ bitmap, file });
      setPhoto(false);
      if (window.innerWidth <= 900)
        document
          .querySelector(".viewer")
          ?.scrollIntoView({
            block: "center",
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
          });
    } catch {
      setLogoError("This image couldn’t be opened. Try a PNG or JPEG.");
    }
  }
  const custom = !colours.some((c) => c.hex === options.base);
  return (
    <main className={"shell" + (night ? " dusk" : "") + (expanded ? " immersive" : "")}>
      <header className="header" inert={expanded}>
        <Link className="brand" href="/" aria-label="C&C Makers home">
          <Wordmark />
        </Link>
        <nav className={menu ? "navigation open" : "navigation"} aria-label="Main navigation">
          <button aria-current="page" onClick={business}>
            For Business
          </button>
          <button onClick={() => open("home")}>For Home</button>
          <button onClick={() => open("nfc")}>NFC Solutions</button>
          <button onClick={() => open("bundles")}>Bundles</button>
          <button onClick={() => open("about")}>About Us</button>
        </nav>
        <div className="headerRight">
          <button className="contact" onClick={() => open("contact")}>
            <MessageCircle />
            Contact us
          </button>
          <button
            className="hamburger"
            onClick={() => setMenu(!menu)}
            aria-expanded={menu}
            aria-label={menu ? "Close menu" : "Open menu"}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      {menu && (
        <button aria-label="Dismiss navigation" className="backdrop" onClick={() => setMenu(false)} />
      )}
      <div className="workbench">
        <nav className="products" aria-label="Business products" inert={expanded}>
          {catalogue.map((c, i) => (
            <button
              key={c.id}
              aria-pressed={i === index}
              onClick={(e) => {
                select(i);
                // On phones the rail is a swipeable strip: centre the chosen product.
                const strip = e.currentTarget.parentElement!,
                  el = e.currentTarget;
                if (strip.scrollWidth > strip.clientWidth)
                  strip.scrollTo({
                    left: el.offsetLeft - (strip.clientWidth - el.offsetWidth) / 2,
                    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
                  });
              }}
            >
              <span className="thumbnail">
                <img src={photo(c.id)} alt="" width="96" height="76" />
              </span>
              <span>{c.label}</span>
            </button>
          ))}
        </nav>
        <Viewer
          index={index}
          artwork={logo?.bitmap || null}
          settings={options}
          expanded={expanded}
          changeExpanded={setExpanded}
          night={night}
          flipLight={() => setNight(!night)}
          photoOn={photoOn}
          setPhoto={setPhoto}
          paused={!!panel}
        />
        <article className="config" aria-label="Product options" inert={expanded}>
          <div className="intro" key={item.id} aria-live="polite">
            <div className="row kickerRow">
              <div className="kicker">Business collection</div>
              <span className="fromPrice" title="Indicative starting price per unit. Your quote confirms GST and the final price.">
                {startingPrice(item) ? startingPrice(item) + " / unit" : "Quote on request"}
              </span>
            </div>
            <h1>{item.name}</h1>
            <p>{item.description}</p>
          </div>
          <hr />
          <div className="optionBlock">
            <div className="row">
              <h2>Base colour</h2>
              <span className="currentColour">{colourName(options.base)}</span>
            </div>
            <div className="swatches" role="group" aria-label="Base colour">
              {colours.map((c, i) => (
                <button
                  key={c.hex}
                  className={"swatch " + ([1, 3, 5].includes(i) ? "light" : "")}
                  style={{ background: c.hex }}
                  aria-label={c.name}
                  title={c.name}
                  aria-pressed={options.base === c.hex}
                  onClick={() => change({ base: c.hex })}
                >
                  {options.base === c.hex && <Check />}
                </button>
              ))}
              <label
                className={"swatch picker" + (custom ? " picked" : "")}
                title="Choose a custom colour"
              >
                <input
                  type="color"
                  value={options.base}
                  aria-label="Custom colour"
                  onChange={(e) => change({ base: e.target.value })}
                />
                {custom ? <span style={{ background: options.base }} /> : <Plus />}
              </label>
            </div>
          </div>
          <div className="optionBlock">
            <div className="row left">
              <h2>Print style</h2>
              <button className="info" aria-label="About print styles" onClick={() => open("styles")}>
                <Info />
              </button>
            </div>
            <div className="finishes" role="group" aria-label="Print style">
              {item.finishes.map((f) => (
                <button
                  key={f}
                  aria-pressed={options.finish === f}
                  onClick={() => change({ finish: f })}
                >
                  {f === "Flat" ? <Square /> : f === "Raised" ? <Layers /> : <Box />}
                  {f}
                </button>
              ))}
            </div>
          </div>
          <div className="extras">
            <div className="row">
              <div className="row left">
                <Wave />
                <h2>{item.fixedNfc ? "NFC included" : "Add NFC"}</h2>
                <button className="info" aria-label="About NFC" onClick={() => open("nfc")}>
                  <Info />
                </button>
              </div>
              {item.fixedNfc ? (
                <span className="included">
                  <Check />
                  Included
                </span>
              ) : (
                <button
                  aria-label="Add NFC"
                  className="toggle"
                  role="switch"
                  aria-checked={options.nfc}
                  onClick={() => change({ nfc: !options.nfc })}
                >
                  <span />
                </button>
              )}
            </div>
            <div className="row">
              <div className="quantityLabel">
                <h2>
                  <label htmlFor="quantity">Quantity</label>
                </h2>
                <small>{item.minimum}</small>
              </div>
              <div className="stepper">
                <button
                  onClick={() => {
                    setEditing(null);
                    change({ qty: qty(options.qty - 1) });
                  }}
                  aria-label="Decrease quantity"
                  disabled={options.qty <= 1}
                >
                  <Minus />
                </button>
                <input
                  id="quantity"
                  value={editing ?? String(options.qty)}
                  inputMode="numeric"
                  maxLength={6}
                  onChange={(e) => {
                    const v = e.target.value.replace(/\D/g, "");
                    setEditing(v);
                    if (v) change({ qty: qty(Number(v)) });
                  }}
                  onFocus={(e) => e.target.select()}
                  onBlur={() => {
                    if (editing !== null) change({ qty: qty(+editing) });
                    setEditing(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.currentTarget.blur();
                  }}
                />
                <button
                  onClick={() => {
                    setEditing(null);
                    change({ qty: qty(options.qty + 1) });
                  }}
                  aria-label="Increase quantity"
                  disabled={options.qty >= 999999}
                >
                  <Plus />
                </button>
              </div>
            </div>
          </div>
          {estimate && (
            <div className="row estimate">
              <h2>Estimated total</h2>
              {estimate} AUD
            </div>
          )}
          <div className="actions">
            <button className="primary" onClick={() => open("quote")}>
              Request a quote
            </button>
            <div className="logoAction">
              <input
                hidden
                ref={uploader}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  addLogo(e.currentTarget.files?.[0]);
                  e.currentTarget.value = "";
                }}
              />
              <button
                className="upload"
                onClick={() => uploader.current?.click()}
                title="Preview a PNG, JPEG or WebP up to 5 MB"
              >
                <Upload />
                {logo ? "Replace logo" : "Upload your logo"}
              </button>
              {logo && (
                <button
                  className="remove"
                  aria-label="Remove uploaded logo"
                  title="Remove logo"
                  onClick={() => {
                    setLogo(null);
                    setLogoError("");
                  }}
                >
                  <X />
                </button>
              )}
            </div>
            {logoError && (
              <p className="error" role="alert">
                {logoError}
              </p>
            )}
          </div>
        </article>
      </div>
      {panel && (
        <Panels
          panel={panel}
          open={open}
          index={index}
          options={options}
          select={select}
          apply={change}
          file={logo?.file || null}
          bundle={bundle}
        />
      )}
    </main>
  );
}
