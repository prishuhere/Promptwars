export interface RateLimitConfig {
  /** Maximum number of requests allowed per window per client key */
  limit: number;
  /** Window duration in milliseconds */
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface Bucket {
  timestamps: number[];
  lastSeen: number;
}

const MAX_TRACKED_KEYS = 2000;

export class SlidingWindowRateLimiter {
  private readonly buckets = new Map<string, Bucket>();
  private readonly limit: number;
  private readonly windowMs: number;
  private lastCleanup = 0;

  constructor(config: RateLimitConfig) {
    this.limit = config.limit;
    this.windowMs = config.windowMs;
  }

  check(key: string, now = Date.now()): RateLimitResult {
    this.pruneIfNeeded(now);

    const cutoff = now - this.windowMs;
    const existing = this.buckets.get(key);
    const active = existing
      ? existing.timestamps.filter((ts) => ts > cutoff)
      : [];

    if (active.length >= this.limit) {
      const oldestActive = active[0] ?? now;
      const retryAfterMs = Math.max(1000, oldestActive + this.windowMs - now);
      this.buckets.set(key, { timestamps: active, lastSeen: now });
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
      };
    }

    active.push(now);
    this.buckets.set(key, { timestamps: active, lastSeen: now });

    return {
      allowed: true,
      remaining: Math.max(0, this.limit - active.length),
      retryAfterSeconds: 0,
    };
  }

  private pruneIfNeeded(now: number): void {
    if (
      now - this.lastCleanup < this.windowMs &&
      this.buckets.size < MAX_TRACKED_KEYS
    ) {
      return;
    }
    this.lastCleanup = now;
    const cutoff = now - this.windowMs;

    for (const [key, bucket] of this.buckets.entries()) {
      if (bucket.lastSeen < cutoff) {
        this.buckets.delete(key);
      }
    }

    if (this.buckets.size >= MAX_TRACKED_KEYS) {
      const overflow = this.buckets.size - Math.floor(MAX_TRACKED_KEYS * 0.75);
      let removed = 0;
      for (const key of this.buckets.keys()) {
        this.buckets.delete(key);
        removed += 1;
        if (removed >= overflow) break;
      }
    }
  }
}

export function extractClientIdentifier(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "anonymous-client";
}

const globalForRateLimits = globalThis as unknown as {
  __rotomRateLimiters?: {
    tutor: SlidingWindowRateLimiter;
    companion: SlidingWindowRateLimiter;
    lesson: SlidingWindowRateLimiter;
    tts: SlidingWindowRateLimiter;
  };
};

export function getApiRateLimiters() {
  if (!globalForRateLimits.__rotomRateLimiters) {
    globalForRateLimits.__rotomRateLimiters = {
      tutor: new SlidingWindowRateLimiter({ limit: 60, windowMs: 60_000 }),
      companion: new SlidingWindowRateLimiter({ limit: 45, windowMs: 60_000 }),
      lesson: new SlidingWindowRateLimiter({ limit: 60, windowMs: 60_000 }),
      tts: new SlidingWindowRateLimiter({ limit: 40, windowMs: 60_000 }),
    };
  } else if (!globalForRateLimits.__rotomRateLimiters.tts) {
    globalForRateLimits.__rotomRateLimiters.tts = new SlidingWindowRateLimiter({
      limit: 40,
      windowMs: 60_000,
    });
  }
  return globalForRateLimits.__rotomRateLimiters;
}
