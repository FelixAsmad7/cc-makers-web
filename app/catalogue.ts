// Display names, sample dimensions and prices belong to each catalogue entry.
// Amounts are in AUD. `fromPrice` is the indicative starting price per unit
// shown as "From AUD $x*". Leave `rates` unset until the studio approves
// exact quantity tiers: only rates produce an estimated total.
export type Rate = {
  from: number;
  unit: number;
  extraColour?: number;
  nfc?: number;
  finish?: Partial<Record<Finish, number>>;
  setup?: number;
};
type Item = {
  id: string;
  name: string;
  label: string;
  description: string;
  dimensions: string;
  fixedNfc: boolean;
  nfc: boolean;
  colour: number;
  finishes: Finish[];
  fromPrice?: number;
  minimum: string;
  // False until the studio has a photo of a printed sample: the Photo view is hidden.
  sample?: boolean;
  rates?: Rate[];
};
export const finishes = ["Flat", "Raised", "Full 3D"] as const;
export type Finish = (typeof finishes)[number];
export const catalogue: Item[] = [
  {
    id: "keychain",
    name: "Keychains",
    label: "Keychains",
    colour: 0,
    dimensions: "45–65 mm",
    fixedNfc: false,
    nfc: true,
    description:
      "Carry your brand on a custom 3D-printed keychain. Add NFC to share a menu, website or social profile with a tap.",
    fromPrice: 4.5,
    minimum: "Suggested runs from 25",
    finishes: [...finishes],
  },
  {
    id: "magnet",
    name: "Magnets",
    label: "Magnets",
    colour: 0,
    dimensions: "50 × 50 mm",
    fixedNfc: false,
    nfc: false,
    description:
      "Turn your logo or illustration into a fridge magnet. Layer colours and shapes to give the design depth.",
    fromPrice: 3.8,
    minimum: "Runs from 25 or home packs",
    finishes: [...finishes],
  },
  {
    id: "coaster",
    name: "Coasters",
    label: "Coasters",
    colour: 0,
    dimensions: "90–100 mm diameter",
    fixedNfc: false,
    nfc: true,
    description:
      "Put your brand on every table. Give guests a quick way to open a drinks list or leave a review over coffee.",
    fromPrice: 7.5,
    minimum: "Venue packs of 10–25+",
    finishes: ["Flat", "Raised"],
  },
  {
    id: "cards",
    name: "NFC Cards",
    label: "NFC Cards",
    colour: 0,
    dimensions: "86 × 54 mm",
    fixedNfc: true,
    nfc: true,
    description:
      "Share your business details with a tap. Add a logo to the front and a QR code on the back for another way to connect.",
    minimum: "From 1 card or team packs",
    finishes: ["Flat", "Raised"],
  },
  {
    id: "stand",
    name: "NFC Stands",
    label: "NFC Stands",
    colour: 0,
    dimensions: "90 × 125 mm",
    fixedNfc: true,
    nfc: true,
    description:
      "Give visitors a tap point at the counter. Link your stand to bookings, a digital menu or your Google review page.",
    fromPrice: 14,
    minimum: "Order from 1 unit",
    finishes: ["Flat", "Raised"],
  },
  {
    id: "plaque",
    name: "NFC Plaques",
    label: "NFC Plaques",
    colour: 0,
    dimensions: "Square or rectangular, size to suit",
    fixedNfc: true,
    nfc: true,
    description:
      "Share your guest Wi-Fi, reviews or bookings from the wall or the desk. Choose a square or rectangular plate, adhesive or freestanding.",
    minimum: "Order from 1 unit",
    sample: false,
    finishes: ["Flat", "Raised"],
  },
];
// Starter packs from the studio. Contents are fixed, prices are quoted.
export const bundles = [
  {
    id: "smart-starter",
    name: "Smart Starter",
    contents: "2 NFC Stands with a review or booking link set up.",
    products: ["stand"],
  },
  {
    id: "venue",
    name: "Venue & Hospitality",
    contents: "25 branded coasters and 2 NFC Stands for menus and reviews.",
    products: ["coaster", "stand"],
  },
  {
    id: "loyalty",
    name: "Customer Loyalty Pilot",
    contents: "50 NFC keychains with a no-app loyalty card set up.",
    products: ["keychain"],
  },
  {
    id: "merch",
    name: "Brand Merchandise",
    contents: "A custom mix of keychains, magnets and coasters for events.",
    products: ["keychain", "magnet", "coaster"],
  },
] as const;
export type BundleId = (typeof bundles)[number]["id"];
export const colours = [
  { name: "Charcoal", hex: "#33363c" },
  { name: "Sand", hex: "#d9cbb7" },
  { name: "Petrol blue", hex: "#226375" },
  { name: "Sage", hex: "#94a18a" },
  { name: "Terracotta", hex: "#c0785c" },
  { name: "Warm white", hex: "#f7f3ea" },
];
export const destinations = [
  "Google reviews",
  "Bookings",
  "Digital menu",
  "Digital business card",
  "Digital loyalty card",
  "Social media",
  "Website",
  "Promotion",
  "Guest Wi-Fi",
  "Other link",
  "Decide later",
];
// How a phone reaches the link. The "Add NFC" switch decides which two apply:
// a chip adds NFC with or without a printed QR backup, no chip leaves QR or nothing.
export const connections = {
  "NFC + QR backup": "Recommended. Tap or scan, works on every phone.",
  "NFC only": "A clean face with a hidden tap chip.",
  "QR code only": "Camera scan, no chip inside.",
  "No smart tech": "Branded product only.",
} as const;
export type Connection = keyof typeof connections;
export const connectionsFor = (nfc: boolean): Connection[] =>
  nfc ? ["NFC + QR backup", "NFC only"] : ["QR code only", "No smart tech"];
export const linkTypes = ["Static link (one-off setup)", "Updatable link", "Not sure yet"] as const;
export const fulfilment = ["Adelaide local pickup", "Australia Post delivery", "Not sure yet"] as const;
export type Settings = { base: string; finish: Finish; nfc: boolean; qty: number };
export const defaults = (item: Item): Settings => ({
  base: colours[item.colour].hex,
  finish: item.id === "cards" ? "Flat" : "Raised",
  nfc: item.nfc,
  qty: 50,
});
export const colourName = (hex: string) => colours.find((c) => c.hex === hex)?.name ?? hex.toUpperCase();
export const photo = (id: string) => "/product-" + id + ".webp";
const aud = (n: number) => n.toLocaleString("en-AU", { style: "currency", currency: "AUD" });
// "From AUD $4.50" or "From AUD $14", or null when the product is priced on request.
export const startingPrice = (item: Item) =>
  item.fromPrice === undefined
    ? null
    : "From AUD " +
      item.fromPrice.toLocaleString("en-AU", {
        style: "currency",
        currency: "AUD",
        minimumFractionDigits: Number.isInteger(item.fromPrice) ? 0 : 2,
      });
export function price(item: Item, opts: Settings, inks: number) {
  const tier = item.rates?.filter((t) => t.from <= opts.qty).sort((a, b) => b.from - a.from)[0];
  if (!tier) return null;
  const unit =
    tier.unit +
    (opts.nfc ? tier.nfc || 0 : 0) +
    (tier.finish?.[opts.finish] || 0) +
    (tier.extraColour || 0) * Math.max(inks - 1, 0);
  return aud(unit * opts.qty + (tier.setup || 0));
}
export const brand = {
  name: "C&C Makers",
  meaning: "Create & Connect",
  tagline: "Create the physical. Connect the digital.",
  location: "Adelaide, South Australia",
  fulfilment: "Local pickup & Australia Post",
};
// Public links stay hidden until they are supplied by the studio.
// Write the phone as it should be dialled from Australia, e.g. "0412 345 678".
export const channels: {
  whatsapp?: string;
  instagram?: string;
  facebook?: string;
  email?: string;
  phone?: string;
} = {
  email: "hello@ccmakers.com.au",
  phone: "0412 345 678",
};
// Turn an Australian number into a tel: link, e.g. 0412 345 678 → tel:+61412345678.
export const dial = (phone: string) => "tel:+61" + phone.replace(/\D/g, "").replace(/^(61|0)/, "");
