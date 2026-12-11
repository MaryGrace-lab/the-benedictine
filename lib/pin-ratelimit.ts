// lib/pin-ratelimit.ts
// Rate limiter for PIN verification — 3 failed attempts per 15 minutes per student.
// Safely checks for Upstash Redis env vars (matching proxy.ts) so local dev never crashes.

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const hasRedisConfig = Boolean(
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
);

const redis = hasRedisConfig ? Redis.fromEnv() : null;

export const pinRatelimit = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(3, "15 m"),
      analytics: true,
      prefix: "ratelimit:pin",
    })
  : null;
