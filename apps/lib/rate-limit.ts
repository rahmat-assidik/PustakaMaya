type Bucket = { failures: number; resetAt: number };

const buckets = new Map<string, Bucket>();
let lastSweep = 0;

export type RateLimitOptions = {
  limit: number;
  windowMs: number;
};

export type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds: number;
};

function positiveNumber(value: string | undefined, fallback: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

const WINDOW_MS = positiveNumber(process.env.AUTH_LOGIN_WINDOW_MS, 15 * 60 * 1000);
const ACCOUNT_LIMIT = positiveNumber(process.env.AUTH_LOGIN_MAX_ATTEMPTS, 5);

/** Batas per akun: ketat, karena satu akun hanya wajar dicoba beberapa kali. */
export const ACCOUNT_OPTIONS: RateLimitOptions = { limit: ACCOUNT_LIMIT, windowMs: WINDOW_MS };
/**
 * Batas per IP sengaja lebih longgar dari batas per akun. Banyak pengguna sah
 * dapat berbagi satu IP (NAT kantor/warnet), jadi batas ketat di sini akan
 * mengunci mereka semua karena ulah satu orang.
 */
export const IP_OPTIONS: RateLimitOptions = { limit: ACCOUNT_LIMIT * 4, windowMs: WINDOW_MS };

function sweep(now: number) {
  // Purge expired buckets at most once per window to keep the map bounded
  // without scanning on every request.
  if (now - lastSweep < WINDOW_MS) return;
  lastSweep = now;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

function read(key: string, now: number) {
  const bucket = buckets.get(key);
  if (!bucket) return null;
  if (bucket.resetAt <= now) {
    buckets.delete(key);
    return null;
  }
  return bucket;
}

function blockedFor(bucket: Bucket, now: number): RateLimitResult {
  return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
}

export function isBlocked(key: string, options: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  const bucket = read(key, now);
  if (bucket && bucket.failures >= options.limit) return blockedFor(bucket, now);
  return { allowed: true, retryAfterSeconds: 0 };
}

export function consumeAttempt(key: string, options: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  sweep(now);

  const bucket = read(key, now);
  if (bucket) {
    if (bucket.failures >= options.limit) return blockedFor(bucket, now);
    bucket.failures += 1;
    return { allowed: true, retryAfterSeconds: 0 };
  }

  buckets.set(key, { failures: 1, resetAt: now + options.windowMs });
  return { allowed: true, retryAfterSeconds: 0 };
}

export function resetAttempts(key: string) {
  buckets.delete(key);
}

type LoginThrottleKey = { key: string; options: RateLimitOptions };

/**
 * Dua kunci dipakai agar percobaan terhadap satu akun tidak mengunci seluruh
 * jaringan kantor (NAT) dan sebaliknya.
 */
export function loginKeys(ip: string, email: string): LoginThrottleKey[] {
  return [
    { key: `ip:${ip}`, options: IP_OPTIONS },
    { key: `account:${email.trim().toLowerCase()}`, options: ACCOUNT_OPTIONS },
  ];
}
