import type { Redis } from 'ioredis'

export async function getJson<T>(redis: Redis, key: string): Promise<T | null> {
  const raw = await redis.get(key)
  if (!raw) return null
  return JSON.parse(raw) as T
}

export async function setJson(redis: Redis, key: string, value: unknown, ttlSeconds: number): Promise<void> {
  const payload = JSON.stringify(value)
  await redis.set(key, payload, 'EX', ttlSeconds)
}
