"use client";

import { useRef, useState, useEffect, type FormEvent } from "react";
import {
  Box,
  Check,
  ChevronDown,
  CircleCheck,
  Coffee,
  Globe,
  Layers,
  MapPin,
  MessageCircle,
  Square,
  X,
} from "lucide-react";
import {
  brand,
  bundles,
  catalogue,
  channels,
  colourName,
  connections,
  connectionsFor,
  destinations,
  dial,
  fulfilment,
  linkTypes,
  photo,
  price,
  startingPrice,
  type BundleId,
  type Settings,
} from "./catalogue";

export type Panel = "contact" | "home" | "nfc" | "about" | "quote" | "styles" | "bundles" | null;
type Props = {
  panel: NonNullable<Panel>;
  open: (panel: Panel, pack?: BundleId | null) => void;
  bundle: BundleId | null;
  index: number;
  options: Settings;
  file: File | null;
  select: (value: number) => void;
  apply: (values: Partial<Settings>) => void;
};
const titles = {
  home: "For Home",
  about: "About us",
  contact: "Contact us",
  nfc: "NFC solutions",
  styles: "Print styles",
  quote: "Request a quote",
  bundles: "Business bundles",
};
const lead = {
  home: "In development",
  about: "C&C Makers",
  contact: "C&C Makers",
  nfc: "Tap to connect",
  styles: "3D printing",
  quote: "Your project",
  bundles: "Ready to start",
};
// Small product photos that show what a bundle contains.
function Contents({ products }: { products: readonly string[] }) {
  return (
    <span className="bundleThumbs">
      {products.map((id) => (
        <img key={id} src={photo(id)} width="52" height="40" alt="" />
      ))}
    </span>
  );
}
const selected = (form: FormData, key: string) => String(form.get(key) || "").trim();

// Cloudflare Turnstile appears only when a site key was set at build time
// (VITE_TURNSTILE_SITE_KEY). The widget adds its token to the form itself.
const turnstileKey = import.meta.env.VITE_TURNSTILE_SITE_KEY;
type TurnstileApi = {
  render: (box: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
let turnstileScript: Promise<void> | undefined;
function loadTurnstile() {
  turnstileScript ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      turnstileScript = undefined;
      reject(new Error("Turnstile unavailable"));
    };
    document.head.appendChild(script);
  });
  return turnstileScript;
}
function Turnstile() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let id: string | undefined,
      gone = false;
    loadTurnstile()
      .then(() => {
        const api = (window as unknown as { turnstile?: TurnstileApi }).turnstile;
        if (!gone && box.current && api)
          id = api.render(box.current, { sitekey: turnstileKey, size: "flexible", theme: "light" });
      })
      .catch(() => {});
    return () => {
      gone = true;
      if (id) (window as unknown as { turnstile?: TurnstileApi }).turnstile?.remove(id);
    };
  }, []);
  return <div className="turnstile" ref={box} />;
}

function Enquiry({ panel, open, index, options, file, bundle }: Props) {
  const [busy, setBusy] = useState(false),
    [issue, setIssue] = useState(""),
    [reference, setReference] = useState(""),
    [attempt, setAttempt] = useState(0);
  const [inks, setInks] = useState("2"),
    [dest, setDest] = useState("Decide later");
  const [picked, setConnection] = useState(connectionsFor(options.nfc)[0]),
    [linkType, setLinkType] = useState<string>(linkTypes[0]),
    [delivery, setDelivery] = useState<string>(fulfilment[0]);
  const item = catalogue[index],
    quote = panel === "quote",
    home = panel === "home",
    pack = panel === "contact" ? bundles.find((b) => b.id === bundle) : undefined;
  // The choices follow the "Add NFC" switch in the configurator.
  const choices = connectionsFor(options.nfc),
    connection = choices.includes(picked) ? picked : choices[0],
    smart = connection !== "No smart tech";
  const estimate = price(item, options, Number(inks) || 1);
  const formTop = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reference) {
      formTop.current?.scrollIntoView({ block: "start" });
      formTop.current?.focus();
    }
  }, [reference]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const details = {
      type: panel,
      name: selected(form, "name"),
      email: selected(form, "email"),
      phone: selected(form, "phone"),
      business: selected(form, "business"),
      message: selected(form, "message"),
      company_url: selected(form, "company_url"),
      bundle: pack?.id ?? "",
      specs: quote
        ? {
            product: item.id,
            ...options,
            dimensions: selected(form, "size"),
            colours: inks,
            design: selected(form, "design"),
            connection,
            linkType: smart ? linkType : "",
            destination: smart ? dest : "",
            url: smart ? selected(form, "url") : "",
            fulfilment: delivery,
          }
        : undefined,
    };
    if (
      !details.name ||
      (!quote && !pack && !details.message) ||
      (quote && !details.specs?.dimensions)
    ) {
      setIssue("Complete the required fields to continue.");
      return;
    }
    const token = selected(form, "cf-turnstile-response");
    if (turnstileKey && !token) {
      setIssue("Please complete the security check to continue.");
      return;
    }
    const body = new FormData();
    body.set("details", JSON.stringify(details));
    if (token) body.set("turnstile", token);
    if (file && quote) body.set("art", file);
    setBusy(true);
    setIssue("");
    try {
      const result = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "X-Studio-Form": "1" },
        body,
      });
      const data = (await result.json()) as { reference?: string; error?: string };
      if (result.ok && data.reference) {
        setReference(data.reference);
      } else setIssue(data.error || "Your enquiry wasn’t saved. Please try again.");
    } catch {
      setIssue("Unable to save your enquiry. Check your connection and try again.");
    } finally {
      // A Turnstile token works once: show a fresh check after each attempt.
      setAttempt((n) => n + 1);
      setBusy(false);
    }
  }
  if (reference)
    return (
      <div className="success" role="status" ref={formTop} tabIndex={-1}>
        <CircleCheck />
        <h3>{quote ? "Quote request received" : "Enquiry received"}</h3>
        <p>
          Keep reference <strong>{reference}</strong> for your records. The studio can use the email you
          provided to follow up.
        </p>
        <button className="primary" onClick={() => open(null)}>
          Back to the collection
        </button>
      </div>
    );
  return (
    <>
      {quote ? (
        <div className="summary">
          <img src={photo(item.id)} width="85" height="75" alt="" />
          <div>
            <b>
              {options.qty} × {item.name}
            </b>
            <p>
              {colourName(options.base)} · {options.finish} · {connection}
            </p>
            {file && (
              <p className="fileName">
                <Check />
                {file.name}
              </p>
            )}
          </div>
          <button type="button" className="textButton" onClick={() => open(null)}>
            Edit
          </button>
        </div>
      ) : pack ? (
        <div className="summary">
          <Contents products={pack.products} />
          <div>
            <b>{pack.name}</b>
            <p>{pack.contents}</p>
          </div>
          <button type="button" className="textButton" onClick={() => open("bundles")}>
            Change
          </button>
        </div>
      ) : home ? (
        <div className="copy">
          <p>
            We&rsquo;re developing a collection of decorative and practical objects for the home, from
            personalised coasters to guest Wi-Fi plaques. Have a particular piece in mind? Tell us how
            you&rsquo;d like to use it.
          </p>
        </div>
      ) : (
        <div className="copy">
          <p>
            Ask about a product, a custom print or an NFC idea. Leave your details so we can reply by
            email.
          </p>
          <div className="location">
            <MapPin />
            {brand.location} · {brand.fulfilment}
          </div>
          {(channels.whatsapp ||
            channels.email ||
            channels.phone ||
            channels.instagram ||
            channels.facebook) && (
            <div className="channels">
              {channels.whatsapp && (
                <a
                  href={"https://wa.me/" + channels.whatsapp.replace(/\D/g, "")}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  WhatsApp
                </a>
              )}
              {channels.email && <a href={"mailto:" + channels.email}>{channels.email}</a>}
              {channels.phone && <a href={dial(channels.phone)}>{channels.phone}</a>}
              {channels.instagram && (
                <a href={channels.instagram} target="_blank" rel="noopener noreferrer">
                  Instagram
                </a>
              )}
              {channels.facebook && (
                <a href={channels.facebook} target="_blank" rel="noopener noreferrer">
                  Facebook
                </a>
              )}
            </div>
          )}
        </div>
      )}
      <form onSubmit={submit} className="form">
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          hidden
          name="company_url"
          aria-hidden="true"
        />
        <div className="two">
          <label>
            Your name
            <input required maxLength={100} name="name" autoComplete="name" placeholder="Full name" />
          </label>
          <label>
            Email address
            <input
              required
              maxLength={254}
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
            />
          </label>
        </div>
        <div className={home ? undefined : "two"}>
          {!home && (
            <label>
              Business name <small>(optional)</small>
              <input name="business" autoComplete="organization" maxLength={150} />
            </label>
          )}
          <label>
            Phone or SMS <small>(optional)</small>
            <input
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={20}
              pattern="[0-9 +\(\)\-]{8,20}"
              placeholder="04xx xxx xxx"
              title="Enter an Australian phone number, e.g. 0412 345 678"
            />
          </label>
        </div>
        {quote && (
          <>
            <div className="two">
              <label>
                Preferred size
                <input
                  name="size"
                  required
                  maxLength={120}
                  placeholder="Include units or say unsure"
                  defaultValue={item.dimensions}
                />
              </label>
              <label>
                Number of colours
                <div className="select">
                  <select value={inks} onChange={(e) => setInks(e.target.value)}>
                    {["1", "2", "3", "4", "5+", "Not sure"].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                  <ChevronDown />
                </div>
              </label>
            </div>
            <label>
              Personalisation
              <div className="select">
                <select name="design">
                  <option value="Logo only">Use my logo on an existing shape</option>
                  <option value="Custom design">Create a fully custom shape and design</option>
                </select>
                <ChevronDown />
              </div>
            </label>
            <div className="two">
              <label>
                Smart connection
                <div className="select">
                  <select
                    value={connection}
                    onChange={(e) => setConnection(e.target.value as typeof connection)}
                  >
                    {choices.map((c) => (
                      <option key={c} value={c} title={connections[c]}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <ChevronDown />
                </div>
              </label>
              <label>
                Delivery
                <div className="select">
                  <select value={delivery} onChange={(e) => setDelivery(e.target.value)}>
                    {fulfilment.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                  <ChevronDown />
                </div>
              </label>
            </div>
            {smart && (
              <>
                <div className="two">
                  <label>
                    Link destination
                    <div className="select">
                      <select value={dest} onChange={(e) => setDest(e.target.value)}>
                        {destinations.map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </select>
                      <ChevronDown />
                    </div>
                  </label>
                  <label>
                    Link type
                    <div className="select">
                      <select value={linkType} onChange={(e) => setLinkType(e.target.value)}>
                        {linkTypes.map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </select>
                      <ChevronDown />
                    </div>
                  </label>
                </div>
                <label>
                  Link <small>(optional)</small>
                  <input
                    type="url"
                    name="url"
                    maxLength={1000}
                    pattern="https?://.+"
                    placeholder="https://"
                    title="Enter a complete link beginning with https:// or http://"
                  />
                </label>
              </>
            )}
          </>
        )}
        <label>
          {quote ? (
            <>
              Design notes <small>(optional)</small>
            </>
          ) : home ? (
            "What would you like to make?"
          ) : pack ? (
            <>
              Your message <small>(optional)</small>
            </>
          ) : (
            "Your message"
          )}
          <textarea
            required={!quote && !pack}
            name="message"
            maxLength={3000}
            rows={quote ? 3 : 4}
            placeholder={
              quote
                ? "Logo placement, colours, custom shape or delivery date…"
                : pack
                  ? "Your venue, colours, links or timing…"
                  : "Tell us about your idea…"
            }
          />
        </label>
        {quote && (
          <p className="note">
            {estimate
              ? "Estimated total " + estimate + " AUD. "
              : startingPrice(item)
                ? startingPrice(item) + " per unit is an indicative starting estimate. "
                : "Priced on request. "}
            We’ll confirm the exact price, GST, minimum quantity and turnaround based on your size and
            design, and send a digital proof for approval before production.{" "}
            {file ? "Your original logo file will be sent with this request." : ""}
          </p>
        )}
        {turnstileKey && <Turnstile key={attempt} />}
        {issue && (
          <p role="alert" className="error">
            {issue}
          </p>
        )}
        <button className="primary" disabled={busy} type="submit">
          {busy ? "Saving…" : quote ? "Send quote request" : "Send enquiry"}
        </button>
      </form>
    </>
  );
}

export function Panels(props: Props) {
  const { panel, open, select, index, options, apply } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  useEffect(() => {
    dialog.current?.scrollTo({ top: 0 });
  }, [panel]);
  const descriptions = {
    Flat: "A flush, front-only design with a smooth back. Ideal for a simple logo or lettering.",
    Raised:
      "A raised front design, also called 2.5D. The back stays flat while the colours and shapes stand out.",
    "Full 3D":
      "A thicker, sculpted design with detail on multiple sides. The final shape depends on your artwork.",
  };
  return (
    <dialog
      className={"dialog dialog-" + panel}
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        open(null);
      }}
      aria-labelledby="panel-heading"
      onClick={(e) => {
        if (e.target === e.currentTarget) open(null);
      }}
    >
      <div className="panelInside" key={panel}>
        <button className="disc closePanel" type="button" onClick={() => open(null)} aria-label="Close">
          <X />
        </button>
        <div className="kicker">{lead[panel]}</div>
        <h2 id="panel-heading">
          {panel === "contact" && props.bundle ? "Ask about a bundle" : titles[panel]}
        </h2>
        {panel === "styles" ? (
          <div className="copy styleCopy">
            {catalogue[index].finishes.map((f) => (
              <button
                key={f}
                aria-pressed={options.finish === f}
                onClick={() => {
                  apply({ finish: f });
                  open(null);
                }}
              >
                {f === "Flat" ? <Square /> : f === "Raised" ? <Layers /> : <Box />}
                <span>
                  <b>{f}</b>
                  <span>{descriptions[f]}</span>
                </span>
                {options.finish === f && <Check />}
              </button>
            ))}
            <p className="note">
              Choose a style to preview it in the studio. The model is illustrative. We’ll confirm the
              exact geometry before printing.
            </p>
          </div>
        ) : panel === "nfc" ? (
          <div className="copy">
            <p>
              Near field communication (NFC) lets a compatible phone read a small chip inside your
              product. Hold the phone close to the symbol, then tap the notification to open your link.
            </p>
            <div className="examples">
              <div>
                <Coffee />
                <div>
                  <h3>At the table</h3>
                  <p>Open a digital menu or a seasonal offer from a coaster.</p>
                </div>
              </div>
              <div>
                <MessageCircle />
                <div>
                  <h3>At the counter</h3>
                  <p>Send guests to your Google review page with a tap on a stand.</p>
                </div>
              </div>
              <div>
                <Globe />
                <div>
                  <h3>On the go</h3>
                  <p>
                    Link a keychain or card to your website, social profile or existing loyalty card.
                  </p>
                </div>
              </div>
            </div>
            <p className="note">
              Every chip can come with a printed QR code as a backup for phones without NFC. Choose a
              static link with no ongoing fees, or an updatable link you can change later. Pick the
              destination in your quote request and supply the exact link whenever it suits you.
            </p>
            <button
              className="primary"
              onClick={() => {
                apply({ nfc: true });
                open(null);
              }}
            >
              {options.nfc
                ? "View " + catalogue[index].label + " with NFC"
                : "Add NFC to " + catalogue[index].label}
            </button>
            {index !== 4 && (
              <button className="textButton" onClick={() => select(4)}>
                Explore NFC Stands
              </button>
            )}
          </div>
        ) : panel === "bundles" ? (
          <div className="copy styleCopy">
            <p>
              Start with a ready-made pack for your venue or event. Every bundle is printed in your
              colours with your logo, and we set up the links for you.
            </p>
            {bundles.map((b) => (
              <button key={b.id} className="bundle" onClick={() => open("contact", b.id)}>
                <Contents products={b.products} />
                <span>
                  <b>{b.name}</b>
                  <span>{b.contents}</span>
                </span>
              </button>
            ))}
            <p className="note">
              Bundles are priced on request. Choose one to send us a message, or{" "}
              <button className="textButton" onClick={() => open("contact")}>
                ask about a custom mix
              </button>
              .
            </p>
          </div>
        ) : panel === "about" ? (
          <div className="copy">
            <img
              className="aboutPicture"
              src="/product-coaster.webp"
              width="800"
              height="600"
              alt="Sand and charcoal coasters with layered 3D prints"
            />
            <p className="tagline">{brand.tagline}</p>
            <p>
              C&amp;C Makers stands for {brand.meaning}. We are a 3D printing studio in Adelaide, South
              Australia, making branded pieces for cafés, breweries, salons, hotels and other local
              businesses.
            </p>
            <p>
              <b>Create</b> covers the physical craft: custom silhouettes, multi-colour relief and
              weighted shapes in your brand colours. <b>Connect</b> is the digital side: a sealed NFC
              chip that opens your reviews, menu, bookings or contact details with a tap.
            </p>
            <p>
              Bring us a logo or a sketch. We can print it on a flat base, build it up in layers or create
              a custom shape. We confirm feasibility, pricing and a digital proof before printing.
            </p>
            <button className="primary" onClick={() => open("contact")}>
              Contact the studio
            </button>
          </div>
        ) : (
          <Enquiry {...props} />
        )}
      </div>
    </dialog>
  );
}
