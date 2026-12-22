import { env } from "cloudflare:workers";
import { lt, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { enquiries, submissions } from "@/db/schema";
import { clientKey, limitMessage, limits } from "./limits";
import { formSchema } from "./schema";

const error = (message: string, status = 400) => Response.json({ error: message }, { status });

// Counts this visitor's recent enquiries and records the new one. Rows older
// than a day are removed first, so the table stays small.
async function overLimit(ip: string): Promise<string | null> {
  const db = getDb(),
    now = Date.now(),
    client = await clientKey(ip, env.RATE_LIMIT_SALT || "cc-makers"),
    t = submissions;
  await db.delete(t).where(lt(t.createdAt, now - limits.daily.window));
  const [counts] = await db
    .select({
      burst: sql<number>`coalesce(sum(${t.client} = ${client} and ${t.createdAt} > ${now - limits.burst.window}), 0)`,
      daily: sql<number>`coalesce(sum(${t.client} = ${client}), 0)`,
      site: sql<number>`coalesce(sum(${t.createdAt} > ${now - limits.site.window}), 0)`,
    })
    .from(t);
  const message = limitMessage(counts);
  if (!message) await db.insert(t).values({ client, createdAt: now });
  return message;
}

// Cloudflare Turnstile, only when TURNSTILE_SECRET_KEY is set.
async function passesTurnstile(token: string, ip: string): Promise<boolean> {
  if (!env.TURNSTILE_SECRET_KEY) return true;
  if (!token) return false;
  const body = new FormData();
  body.set("secret", env.TURNSTILE_SECRET_KEY);
  body.set("response", token);
  if (ip !== "local") body.set("remoteip", ip);
  try {
    const result = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
    });
    return ((await result.json()) as { success?: boolean }).success === true;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (
    request.headers.get("sec-fetch-site") === "cross-site" ||
    request.headers.get("x-studio-form") !== "1"
  )
    return error("Please use the form on this site.", 403);
  if (Number(request.headers.get("content-length") || 0) > 5_300_000)
    return error("Please choose artwork under 5 MB.", 413);
  const form = await request.formData().catch(() => null);
  if (!form) return error("Please check the form and try again.");
  let input;
  try {
    input = formSchema.parse(JSON.parse(String(form.get("details"))));
  } catch {
    return error("Please check your details and any links, then try again.");
  }
  const ip = request.headers.get("cf-connecting-ip") || "local";
  try {
    const limited = await overLimit(ip);
    if (limited) return error(limited, 429);
  } catch {
    return error("We couldn't save your enquiry. Please try again.", 503);
  }
  if (!(await passesTurnstile(String(form.get("turnstile") || ""), ip)))
    return error("Please complete the security check and try again.", 403);
  const reference = "CC-" + crypto.randomUUID().slice(0, 8).toUpperCase();
  const file = form.get("art");
  let artwork: string | null = null;
  if (file && typeof file !== "string" && input.type === "quote") {
    if (!file.size || file.size > 5 * 1024 * 1024) return error("Choose an image up to 5 MB.");
    const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const matches = (...sig: number[]) => sig.every((x, i) => x === head[i]);
    const fmt = matches(137, 80, 78, 71, 13, 10, 26, 10)
      ? "png"
      : matches(255, 216, 255)
        ? "jpeg"
        : matches(82, 73, 70, 70) && String.fromCharCode(...head.slice(8)) === "WEBP"
          ? "webp"
          : "";
    if (!fmt || file.type !== "image/" + fmt) return error("Choose a PNG, WebP or JPEG image.");
    if (!env.BUCKET) return error("Artwork storage is unavailable. Please try again.", 503);
    artwork = "logos/" + reference + "-" + crypto.randomUUID() + "." + fmt;
    try {
      await env.BUCKET.put(artwork, await file.arrayBuffer(), {
        httpMetadata: { contentType: file.type },
      });
    } catch {
      return error("We couldn't save the logo. Please try again.", 503);
    }
  }
  try {
    await getDb()
      .insert(enquiries)
      .values({
        reference,
        type: input.type,
        name: input.name,
        email: input.email,
        phone: input.phone || null,
        business: input.business || null,
        product: input.specs?.product || (input.bundle ? "bundle:" + input.bundle : null),
        specifications: input.specs ? JSON.stringify(input.specs) : null,
        message: input.message || null,
        artwork,
      });
    return Response.json({ reference }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    if (artwork) await env.BUCKET?.delete(artwork).catch(() => {});
    return error("We couldn't save your enquiry. Please try again.", 503);
  }
}
