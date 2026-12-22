import type { CSSProperties } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Gift,
  Mail,
  MapPin,
  Phone,
  Repeat2,
  Star,
  Tag,
  Wifi,
} from "lucide-react";
import "./home/home.css";
import { brand, bundles, catalogue, channels, dial, photo, startingPrice } from "./catalogue";
import { Lab } from "./home/lab";
import { Motion } from "./home/motion";
import { Reel } from "./home/reel";

// Stagger for reveals: each item waits a little longer than the one before.
const delay = (i: number) => ({ "--d": i * 80 + "ms" }) as CSSProperties;
const studio = (query = "") => "/studio" + (query ? "?" + query : "");
const venues = [
  {
    src: "/home/brewery.webp",
    kicker: "Craft breweries & taprooms",
    title: "Hop-shaped coasters that open tonight’s tap list",
    product: "coaster",
    wide: true,
  },
  {
    src: "/home/reception.webp",
    kicker: "Wellness studios & salons",
    title: "Sculpted reception stands that take bookings",
    product: "stand",
  },
  {
    src: "/home/loyalty.webp",
    kicker: "Bakeries & local retail",
    title: "Loyalty keychains without an app",
    product: "keychain",
  },
  {
    src: "/home/card.webp",
    kicker: "Founders, teams & events",
    title: "Business cards that share your details in one tap",
    product: "cards",
    wide: true,
  },
];
const steps = ["Your custom object", "Tap or scan", "Opens in the browser", "No app needed"];
const uses = [
  { icon: Star, label: "Google reviews" },
  { icon: CalendarDays, label: "Menus & bookings" },
  { icon: Repeat2, label: "No-app loyalty" },
  { icon: Tag, label: "Promotions" },
  { icon: Wifi, label: "Guest Wi-Fi & links" },
  { icon: ArrowUpRight, label: "Static or updatable links" },
];

function Wordmark({ light = false }: { light?: boolean }) {
  return (
    <span className={"hBrand" + (light ? " light" : "")}>
      <img src="/favicon.svg" width="38" height="32" alt="" />
      <span>
        C&amp;C Makers
        <small>{brand.meaning}</small>
      </span>
    </span>
  );
}

export default function Home() {
  return (
    <div className="home">
      <Motion />
      <header className="hHeader" data-header>
        <a href="#top" className="hBrandLink" aria-label="C&C Makers, back to top">
          <Wordmark />
        </a>
        <nav aria-label="Sections">
          <a href="#lab">Live lab</a>
          <a href="#venues">Venues</a>
          <a href="#products">Products</a>
          <a href="#bundles">Bundles</a>
          <a href="#about">About</a>
        </nav>
        <a className="hBtn dark small" href={studio()}>
          Open the 3D studio
          <ArrowRight />
        </a>
      </header>

      <main id="top">
        <section className="hHero">
          <div className="hHeroCopy">
            <p className="hKicker hRise">3D printing &amp; NFC · {brand.location}</p>
            <h1>
              <span className="hLine">
                <span>Create the physical.</span>
              </span>
              <span className="hLine accent">
                <span>Connect the digital.</span>
              </span>
            </h1>
            <p className="hLede hRise" style={delay(3)}>
              Custom-shaped 3D products with sealed NFC and QR, made in your brand colours. One tap
              opens your reviews, menu, bookings or loyalty card.
            </p>
            <div className="hCtas hRise" style={delay(4)}>
              <a className="hBtn primary" href={studio()}>
                Design yours in 3D
                <ArrowRight />
              </a>
              <a className="hBtn ghost" href="#lab">
                Try the live lab
              </a>
            </div>
            <ul className="hFacts hRise" style={delay(5)}>
              <li>
                <b>From 1 unit</b>
                <span>Stands, cards &amp; plaques</span>
              </li>
              <li>
                <b>NFC + QR</b>
                <span>Works on every phone</span>
              </li>
              <li>
                <b>Adelaide made</b>
                <span>Pickup or Australia Post</span>
              </li>
            </ul>
          </div>
          <Reel />
        </section>

        <section id="lab" className="hDark hLab">
          <div className="hWrap">
            <div className="hHead" data-reveal>
              <div>
                <p className="hKicker cyan">Live lab</p>
                <h2>Tap to see what your customers see</h2>
                <p>
                  Choose a printed object. The phone shows the page it opens: a loyalty pass, a tap list, a
                  review page or a contact card.
                </p>
              </div>
              <span className="hChip dark">
                <i />
                No app · Opens in the browser
              </span>
            </div>
            <Lab />
          </div>
        </section>

        <section id="venues" className="hVenues">
          <div className="hWrap">
            <div className="hHead" data-reveal>
              <div>
                <p className="hKicker">Made for real venues</p>
                <h2>Every piece takes the shape and colours of the brand it carries</h2>
              </div>
              <a className="hLink" href={studio()}>
                Plan your setup
                <ArrowRight />
              </a>
            </div>
            <div className="hBento">
              {venues.map((v, i) => (
                <a
                  key={v.src}
                  href={studio("product=" + v.product)}
                  className={"hVenue" + (v.wide ? " wide" : "")}
                  data-reveal
                  style={delay(i)}
                >
                  <img src={v.src} alt="" width="1200" height="675" loading="lazy" />
                  <span>
                    <small>{v.kicker}</small>
                    <b>{v.title}</b>
                    <em>
                      See it in 3D
                      <ArrowRight />
                    </em>
                  </span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section id="products" className="hProducts">
          <div className="hWrap">
            <div className="hHead" data-reveal>
              <div>
                <p className="hKicker">The catalogue</p>
                <h2>Start with one smart stand or order a branded run</h2>
              </div>
              <a className="hLink" href={studio()}>
                Open the 3D studio
                <ArrowRight />
              </a>
            </div>
            <div className="hCards">
              {catalogue.map((item, i) => (
                <a
                  key={item.id}
                  href={studio("product=" + item.id)}
                  className="hCard"
                  data-reveal
                  style={delay(i % 3)}
                >
                  <span className="hCardPhoto">
                    <img
                      src={item.id === "plaque" ? "/home/plaques.webp" : photo(item.id)}
                      alt=""
                      width="800"
                      height="600"
                      loading="lazy"
                    />
                  </span>
                  <span className="hCardBody">
                    <span className="hCardTop">
                      <b>{item.name}</b>
                      <em>{startingPrice(item) ? startingPrice(item) + "*" : "Quote on request"}</em>
                    </span>
                    <span className="hCardText">{item.description}</span>
                    <span className="hCardFoot">
                      <small>
                        {item.minimum} · {item.dimensions}
                      </small>
                      <span className="hCardGo">
                        Customise in 3D
                        <ArrowRight />
                      </span>
                    </span>
                  </span>
                </a>
              ))}
            </div>
            <p className="hFootnote" data-reveal>
              *Indicative starting price per unit in Australian dollars. Exact pricing, GST, minimum
              quantities and turnaround are confirmed on your quote.
            </p>
          </div>
        </section>

        <section id="bundles" className="hBundles">
          <div className="hWrap">
            <div className="hHead" data-reveal>
              <div>
                <p className="hKicker">Ready to start</p>
                <h2>Business bundles</h2>
              </div>
            </div>
            <div className="hPacks">
              {bundles.map((b, i) => (
                <a key={b.id} href={studio("bundle=" + b.id)} className="hPack" data-reveal style={delay(i)}>
                  <span className="hPackThumbs">
                    {b.products.map((p) => (
                      <img key={p} src={photo(p)} alt="" width="64" height="48" loading="lazy" />
                    ))}
                  </span>
                  <b>{b.name}</b>
                  <span>{b.contents}</span>
                  <em>
                    Ask about this pack
                    <ArrowRight />
                  </em>
                </a>
              ))}
            </div>
            <a className="hHomeCard" href={studio("panel=home")} data-reveal>
              <img src="/home/home.webp" alt="" width="1000" height="750" loading="lazy" />
              <span>
                <small>
                  <Gift />
                  For home &amp; gifts
                </small>
                <b>Designed for everyday living, too</b>
                <span>
                  Small-batch personalised coasters, guest Wi-Fi plaques and custom gifts made to suit
                  modern interiors.
                </span>
                <em>
                  Request a personal or gift order
                  <ArrowRight />
                </em>
              </span>
            </a>
            <div className="hCustom" data-reveal>
              <div>
                <b>Have a custom shape or a special event in mind?</b>
                <p>
                  Share your logo or a sketch for pieces outside the catalogue. We confirm feasibility,
                  pricing and a digital proof before printing.
                </p>
              </div>
              <a className="hBtn primary" href={studio("panel=contact")}>
                Start a custom project
                <ArrowRight />
              </a>
            </div>
          </div>
        </section>

        <section id="about" className="hDark hAbout">
          <div className="hWrap hAboutGrid">
            <figure className="hMacro" data-reveal>
              <img
                src="/home/tech-macro-nfc.webp"
                alt="Matte stand and coaster beside a copper NFC antenna inlay"
                width="1200"
                height="675"
                loading="lazy"
              />
              <figcaption>
                <span>Passive NFC inlay in a matte housing</span>
                <span className="cyan">No battery · Tap or scan</span>
              </figcaption>
            </figure>
            <div className="hAboutCopy">
              <p className="hKicker cyan" data-reveal>
                About us · {brand.location}
              </p>
              <h2 data-reveal style={delay(1)}>
                Why we’re called <span>Create &amp; Connect.</span>
              </h2>
              <p data-reveal style={delay(2)}>
                Every product pairs precise physical craft with an instant digital connection, designed
                and printed locally in Adelaide.
              </p>
              <dl className="hPillars">
                <div data-reveal style={delay(3)}>
                  <dt>C1</dt>
                  <dd>
                    <b>Create: precise physical craft</b>
                    Custom silhouettes, multi-colour matte relief and weighted shapes in your brand
                    identity.
                  </dd>
                </div>
                <div data-reveal style={delay(4)}>
                  <dt>C2</dt>
                  <dd>
                    <b>Connect: instant digital action</b>
                    A sealed NFC chip with a QR backup. One tap opens reviews, menus, bookings, contact
                    details or a loyalty pass.
                  </dd>
                </div>
              </dl>
              <ol className="hSteps" data-reveal style={delay(5)}>
                {steps.map((s, i) => (
                  <li key={s}>
                    <span>{i + 1}</span>
                    {s}
                  </li>
                ))}
              </ol>
            </div>
            <ul className="hUses" data-reveal>
              {uses.map(({ icon: Icon, label }) => (
                <li key={label}>
                  <Icon />
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="hFooter" id="contact">
        <div className="hWrap hFooterGrid">
          <div>
            <Wordmark light />
            <p>Bespoke physical products and smart NFC and QR experiences made in Adelaide, South Australia.</p>
            <p className="hWhere">
              <MapPin />
              {brand.location} · {brand.fulfilment}
            </p>
          </div>
          <nav aria-label="Footer">
            <b>Explore</b>
            <a href="#lab">Live lab</a>
            <a href="#venues">Venues</a>
            <a href="#products">Products</a>
            <a href="#bundles">Bundles</a>
            <a href={studio()}>3D studio</a>
          </nav>
          <div className="hDirect">
            <b>Get in touch</b>
            {channels.email && (
              <a href={"mailto:" + channels.email}>
                <Mail />
                {channels.email}
              </a>
            )}
            {channels.phone && (
              <a href={dial(channels.phone)}>
                <Phone />
                {channels.phone}
              </a>
            )}
            <a className="hBtn ghostDark small" href={studio("panel=contact")}>
              Send us a message
              <ArrowRight />
            </a>
          </div>
        </div>
        <div className="hWrap hLegal">
          <span>© 2026 C&amp;C Makers ({brand.meaning}) · Adelaide, SA · Indicative AUD pricing</span>
          <a href={studio("panel=quote")}>Request a quote</a>
        </div>
      </footer>
    </div>
  );
}
