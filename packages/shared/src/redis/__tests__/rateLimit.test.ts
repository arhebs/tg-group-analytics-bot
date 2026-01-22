import { describe, expect, test } from 'vitest'

import { fixedWindowRateLimit } from '../rateLimit.js'

type FakeRedis = {
  store: Map<string, { value: number; expiresAtMs?: number }>
  nowMs: number
  incr(key: string): Promise<number>
  expire(key: string, seconds: number): Promise<number>
  ttl(key: string): Promise<number>
}

function makeRedis(): FakeRedis {
  return {
    store: new Map(),
    nowMs: Date.now(),
    async incr(key: string) {
      const cur = this.store.get(key)
      const next = (cur?.value ?? 0) + 1
      this.store.set(key, { ...cur, value: next })
      return next
    },
    async expire(key: string, seconds: number) {
      const cur = this.store.get(key)
      if (!cur) return 0
      this.store.set(key, { ...cur, expiresAtMs: this.nowMs + seconds * 1000 })
      return 1
    },
    async ttl(key: string) {
      const cur = this.store.get(key)
      if (!cur?.expiresAtMs) return -1
      const diffMs = cur.expiresAtMs - this.nowMs
      return diffMs > 0 ? Math.ceil(diffMs / 1000) : -2
    }
  }
}

describe('fixedWindowRateLimit', () => {
  test('blocks after limit', async () => {
    const redis = makeRedis()

    const key = 'rl:test'
    const a = await fixedWindowRateLimit({ redis, key, windowSeconds: 10, limit: 2 })
    const b = await fixedWindowRateLimit({ redis, key, windowSeconds: 10, limit: 2 })
    const c = await fixedWindowRateLimit({ redis, key, windowSeconds: 10, limit: 2 })

    expect(a.allowed).toBe(true)
    expect(b.allowed).toBe(true)
    expect(c.allowed).toBe(false)
    if (!c.allowed) expect(c.retryAfterSeconds).toBeGreaterThan(0)
  })
})
