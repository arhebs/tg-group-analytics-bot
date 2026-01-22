import { Redis } from 'ioredis'

let redisSingleton: Redis | null = null

export function getRedis(redisUrl?: string): Redis {
  if (redisSingleton) return redisSingleton

  const url = redisUrl ?? process.env.REDIS_URL
  if (!url) throw new Error('Missing REDIS_URL')

  redisSingleton = new Redis(url)
  return redisSingleton
}

export async function closeRedis(): Promise<void> {
  if (!redisSingleton) return
  const r = redisSingleton
  redisSingleton = null
  await r.quit()
}
