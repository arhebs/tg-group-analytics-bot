import type { Redis } from 'ioredis'

export type RedisRateLimitClient = Pick<Redis, 'incr' | 'expire' | 'ttl'>

export type RateLimitResult =
  | { allowed: true; limit: number; remaining: number; retryAfterSeconds: 0 }
  | { allowed: false; limit: number; remaining: 0; retryAfterSeconds: number }

export async function fixedWindowRateLimit(params: {
  redis: RedisRateLimitClient
  key: string
  windowSeconds: number
  limit: number
}): Promise<RateLimitResult> {
  const count = await params.redis.incr(params.key)
  if (count === 1) {
    await params.redis.expire(params.key, params.windowSeconds)
  }

  if (count > params.limit) {
    const ttl = await params.redis.ttl(params.key)
    return {
      allowed: false,
      limit: params.limit,
      remaining: 0,
      retryAfterSeconds: ttl > 0 ? ttl : params.windowSeconds
    }
  }

  return {
    allowed: true,
    limit: params.limit,
    remaining: Math.max(0, params.limit - count),
    retryAfterSeconds: 0
  }
}
