import { NextRequest, NextResponse } from "next/server";

interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  keyPrefix?: string;
}

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

const memoryStore = new Map<string, RateLimitEntry>();

/**
 * In-memory rate limiter (for single-instance deployments)
 * For production multi-instance, use Redis-based store
 */
export function createRateLimiter(config: RateLimitConfig) {
  const { windowMs, maxRequests, keyPrefix = "rl" } = config;

  return function rateLimit(request: NextRequest, identifier?: string): NextResponse | null {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";
    const key = `${keyPrefix}:${identifier || ip}`;

    const now = Date.now();
    const entry = memoryStore.get(key);

    if (!entry || now > entry.resetTime) {
      // First request or window expired
      memoryStore.set(key, { count: 1, resetTime: now + windowMs });
      return null; // Allow
    }

    if (entry.count >= maxRequests) {
      // Rate limited
      const retryAfter = Math.ceil((entry.resetTime - now) / 1000);
      const response = NextResponse.json(
        { error: "Too many requests", retryAfter },
        { status: 429 }
      );
      response.headers.set("Retry-After", String(retryAfter));
      response.headers.set("X-RateLimit-Limit", String(maxRequests));
      response.headers.set("X-RateLimit-Remaining", "0");
      response.headers.set("X-RateLimit-Reset", String(Math.ceil(entry.resetTime / 1000)));
      return response;
    }

    // Increment and allow
    entry.count++;
    memoryStore.set(key, entry);

    const response = NextResponse.next();
    response.headers.set("X-RateLimit-Limit", String(maxRequests));
    response.headers.set("X-RateLimit-Remaining", String(maxRequests - entry.count));
    response.headers.set("X-RateLimit-Reset", String(Math.ceil(entry.resetTime / 1000)));
    return null; // Allow
  };
}

// Pre-configured rate limiters
export const authRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 10, // 10 attempts per window
  keyPrefix: "auth",
});

export const apiRateLimit = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 60, // 60 requests per minute
  keyPrefix: "api",
});

export const scanRateLimit = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 30, // 30 scans per minute
  keyPrefix: "scan",
});

export const purchaseRateLimit = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 20, // 20 purchases per minute
  keyPrefix: "purchase",
});

/**
 * Apply rate limiter to a route handler
 */
export function withRateLimit<T extends (...args: unknown[]) => Promise<NextResponse>>(
  handler: T,
  limiter: (req: NextRequest) => NextResponse | null
): T {
  return (async (request: NextRequest, ...args: unknown[]) => {
    const rateLimitResponse = limiter(request);
    if (rateLimitResponse) return rateLimitResponse;
    return handler(request, ...args);
  }) as T;
}

/**
 * Clean up expired entries periodically (call from cron)
 */
export function cleanupRateLimitStore() {
  const now = Date.now();
  for (const [key, entry] of memoryStore.entries()) {
    if (now > entry.resetTime) {
      memoryStore.delete(key);
    }
  }
}