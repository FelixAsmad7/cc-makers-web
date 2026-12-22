import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { enquiries } from "@/db/schema";

export const dynamic = "force-dynamic";

const realm = 'Basic realm="C&C Makers logos", charset="UTF-8"';

// Compares two strings in constant time by hashing both first, so a wrong
// guess takes as long as a right one whatever its length.
async function same(a: string, b: string): Promise<boolean> {
  const hash = (s: string) => crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  const [x, y] = (await Promise.all([hash(a), hash(b)])).map((d) => new Uint8Array(d));
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

// The browser's own sign-in box (HTTP Basic) checked against ADMIN_USER and
// ADMIN_PASSWORD, which live as secrets in the Cloudflare account.
async function signedIn(request: Request): Promise<boolean> {
  const header = request.headers.get("authorization") || "";
  if (!env.ADMIN_PASSWORD || !header.startsWith("Basic ")) return false;
  let pair: string;
  try {
    pair = new TextDecoder().decode(Uint8Array.from(atob(header.slice(6)), (c) => c.charCodeAt(0)));
  } catch {
    return false;
  }
  const split = pair.indexOf(":");
  if (split < 0) return false;
  const [user, password] = await Promise.all([
    same(pair.slice(0, split), env.ADMIN_USER || "studio"),
    same(pair.slice(split + 1), env.ADMIN_PASSWORD),
  ]);
  return user && password;
}

// The private enquiries table holds the complete randomised path. There is
// no public list and the short customer reference cannot be used to fetch art.
export async function GET(request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const missing = () => new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  // Without a password set, downloads are switched off and look like any missing page.
  if (!env.BUCKET || !env.ADMIN_PASSWORD) return missing();
  if (!/^CC-[0-9A-F]{8}-[a-f0-9-]{36}\.(png|webp|jpeg)$/.test(file)) return missing();
  // The sign-in is checked before the file is looked up, so a guess cannot
  // tell whether a logo exists.
  if (!(await signedIn(request)))
    return new Response("Sign in to download this logo.", {
      status: 401,
      headers: { "WWW-Authenticate": realm, "Cache-Control": "no-store" },
    });
  const key = "logos/" + file;
  const [row] = await getDb()
    .select({ code: enquiries.reference })
    .from(enquiries)
    .where(eq(enquiries.artwork, key))
    .limit(1);
  if (!row) return missing();
  const object = await env.BUCKET.get(key);
  if (!object) return missing();
  return new Response(object.body as unknown as ReadableStream, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Content-Disposition":
        'attachment; filename="' + row.code + "-logo." + file.split(".").pop() + '"',
    },
  });
}
