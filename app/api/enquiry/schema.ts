import { z } from "zod";
import {
  bundles,
  catalogue,
  connections,
  connectionsFor,
  destinations,
  finishes,
  fulfilment,
  linkTypes,
  type BundleId,
  type Connection,
} from "../../catalogue.ts";

// Kept apart from route.ts so the rules can be tested without the Worker runtime.
const details = z
  .object({
    product: z.string(),
    base: z.string().regex(/^#[0-9a-f]{6}$/i),
    finish: z.enum(finishes),
    qty: z.number().int().min(1).max(999999),
    dimensions: z.string().trim().min(1).max(120),
    colours: z.string().max(30),
    design: z.enum(["Logo only", "Custom design"]),
    nfc: z.boolean(),
    connection: z.enum(Object.keys(connections) as [Connection, ...Connection[]]),
    linkType: z.union([z.literal(""), z.enum(linkTypes)]),
    destination: z.string().max(40),
    url: z.union([
      z.literal(""),
      z
        .string()
        .url()
        .max(1000)
        .regex(/^https?:\/\//i),
    ]),
    fulfilment: z.enum(fulfilment),
  })
  .refine((d) => {
    const item = catalogue.find((i) => i.id === d.product);
    const smart = d.connection !== "No smart tech";
    return (
      !!item &&
      item.finishes.includes(d.finish) &&
      (!item.fixedNfc || d.nfc) &&
      connectionsFor(d.nfc).includes(d.connection) &&
      (smart
        ? destinations.includes(d.destination) && d.linkType !== ""
        : !d.url && !d.destination && !d.linkType)
    );
  });

export const formSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    email: z.string().trim().email().max(254),
    phone: z
      .string()
      .trim()
      .regex(/^(|[0-9 +()-]{8,20})$/)
      .default(""),
    business: z.string().trim().max(150),
    message: z.string().trim().max(3000),
    type: z.enum(["quote", "contact", "home"]),
    specs: details.optional(),
    // A bundle enquiry is a contact message about one of the starter packs.
    bundle: z
      .union([z.literal(""), z.enum(bundles.map((b) => b.id) as [BundleId, ...BundleId[]])])
      .default(""),
    company_url: z.literal(""),
  })
  .refine((d) =>
    d.type === "quote"
      ? !!d.specs && !d.bundle
      : !d.specs && (d.type === "contact" || !d.bundle) && (!!d.message || !!d.bundle),
  );
export type EnquiryInput = z.infer<typeof formSchema>;
