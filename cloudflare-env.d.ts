declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    /** Login for /logos/<file>. Downloads stay off while ADMIN_PASSWORD is unset. */
    ADMIN_USER?: string;
    ADMIN_PASSWORD?: string;
    /** Hashes visitor IPs for the enquiry limit. */
    RATE_LIMIT_SALT?: string;
    /** Turns on the Turnstile check when set. */
    TURNSTILE_SECRET_KEY?: string;
  }
}

interface ImportMetaEnv {
  readonly VITE_TURNSTILE_SITE_KEY?: string;
}
