// How many enquiries the site accepts before asking a visitor to wait. A real
// customer sends one or two; these numbers only stop scripts filling the database.
export const minute = 60_000;
export const limits = {
  /** One visitor in ten minutes. */
  burst: { max: 5, window: 10 * minute },
  /** One visitor in a day. */
  daily: { max: 20, window: 24 * 60 * minute },
  /** Every visitor together in an hour, a ceiling for floods from many addresses. */
  site: { max: 150, window: 60 * minute },
} as const;

export type Counts = { burst: number; daily: number; site: number };

/** The message to show when a limit is reached, or null when the enquiry may go ahead. */
export function limitMessage(counts: Counts): string | null {
  if (counts.burst >= limits.burst.max || counts.daily >= limits.daily.max)
    return "You've sent several enquiries already. Please wait a little, or email us directly.";
  if (counts.site >= limits.site.max)
    return "We're receiving a lot of enquiries right now. Please try again shortly, or email us directly.";
  return null;
}

/** A salted SHA-256 of the visitor's IP address, so no real address is stored. */
export async function clientKey(ip: string, salt: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + "|" + ip));
  return Array.from(new Uint8Array(digest).slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}
