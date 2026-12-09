import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import type { SecondaryStorage } from "better-auth";
import { serverEnv } from "@/env";

const redisUrl = serverEnv.UPSTASH_REDIS_REST_URL;
const redisToken = serverEnv.UPSTASH_REDIS_REST_TOKEN;

export const hasUpstashConfig = Boolean(redisUrl && redisToken);

export const redis = hasUpstashConfig
  ? new Redis({
      url: redisUrl!,
      token: redisToken!,
    })
  : null;

export const redisSecondaryStorage: SecondaryStorage | undefined = redis
  ? {
      async get(key) {
        return await redis.get<string>(key);
      },
      async getAndDelete(key) {
        return await redis.getdel<string>(key);
      },
      async increment(key, ttl) {
        if (!Number.isInteger(ttl) || ttl <= 0) {
          throw new TypeError("Redis increment TTL must be a positive integer");
        }
        const [value] = await redis
          .multi()
          .incr(key)
          .expire(key, ttl, "NX")
          .exec<[number, number]>();
        return Number(value);
      },
      async set(key, value, ttl) {
        if (ttl) {
          await redis.set(key, value, { ex: ttl });
        } else {
          await redis.set(key, value);
        }
      },
      async delete(key) {
        await redis.del(key);
      },
    }
  : undefined;

const upstashAuthLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(5, "60 s"),
      analytics: true,
      prefix: "deftly:ratelimit:auth",
    })
  : null;

const upstashAiLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(10, "60 s"),
      analytics: true,
      prefix: "deftly:ratelimit:ai",
    })
  : null;

interface MemoryWindow {
  count: number;
  resetAt: number;
}

const authMemoryBuckets = new Map<string, MemoryWindow>();
const aiMemoryBuckets = new Map<string, MemoryWindow>();

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
}

async function checkSlidingLimit(
  upstashLimiter: Ratelimit | null,
  buckets: Map<string, MemoryWindow>,
  identifier: string,
  maxRequests: number,
  windowMs: number,
): Promise<RateLimitResult> {
  if (upstashLimiter) {
    const result = await upstashLimiter.limit(identifier);
    return {
      success: result.success,
      limit: result.limit,
      remaining: result.remaining,
      reset: result.reset,
    };
  }

  const now = Date.now();
  const current = buckets.get(identifier);

  if (!current || now >= current.resetAt) {
    const resetAt = now + windowMs;
    buckets.set(identifier, { count: 1, resetAt });
    return {
      success: true,
      limit: maxRequests,
      remaining: maxRequests - 1,
      reset: resetAt,
    };
  }

  if (current.count >= maxRequests) {
    return {
      success: false,
      limit: maxRequests,
      remaining: 0,
      reset: current.resetAt,
    };
  }

  current.count += 1;
  return {
    success: true,
    limit: maxRequests,
    remaining: Math.max(0, maxRequests - current.count),
    reset: current.resetAt,
  };
}

/**
 * Enforces sliding-window rate limiting on login/register endpoints via Upstash Redis,
 * falling back to an in-memory bucket in local dev when Upstash env vars are not set.
 */
export async function checkAuthRateLimit(
  identifier: string,
): Promise<RateLimitResult> {
  return checkSlidingLimit(
    upstashAuthLimiter,
    authMemoryBuckets,
    identifier,
    5,
    60_000,
  );
}

/**
 * Enforces sliding-window rate limiting on AI breakdown requests per user.
 */
export async function checkAiRateLimit(
  userId: string,
): Promise<RateLimitResult> {
  return checkSlidingLimit(
    upstashAiLimiter,
    aiMemoryBuckets,
    `ai:${userId}`,
    10,
    60_000,
  );
}
