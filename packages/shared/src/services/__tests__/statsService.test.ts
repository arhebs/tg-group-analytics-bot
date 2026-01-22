import { describe, expect, test, vi } from 'vitest'

const h = vi.hoisted(() => {
  const data = new Map<string, string>()
  const fakeRedis = {
    data,
    get: vi.fn(async (key: string) => data.get(key) ?? null),
    set: vi.fn(async (key: string, value: string) => {
      data.set(key, value)
      return 'OK' as const
    })
  }

  const msg = {
    getTopUsersByMessageCount: vi.fn(async () => [{ userId: '42', messageCount: '3' }]),
    getChatAggregate: vi.fn(async () => ({ totalMessages: '3', totalUsers: '1' }))
  }

  const users = {
    getByIds: vi.fn(async () => [{ userId: '42', isBot: false, username: 'neo', firstName: 'Neo', lastName: null }])
  }

  return { fakeRedis, msg, users }
})

vi.mock('../../redis/client.js', () => ({ getRedis: () => h.fakeRedis }))
vi.mock('../../models/MessageModel.js', () => ({ MessageModel: h.msg }))
vi.mock('../../models/UserModel.js', () => ({ UserModel: h.users }))

import { getChatStats, statsCacheKey } from '../statsService.js'

test('statsCacheKey stable', () => {
  expect(statsCacheKey({ chatId: '1', range: 'week' })).toBe('stats:v1:1:week')
})

describe('getChatStats', () => {
  test('cache miss then hit', async () => {
    h.fakeRedis.data.clear()
    h.msg.getTopUsersByMessageCount.mockClear()
    h.msg.getChatAggregate.mockClear()
    h.users.getByIds.mockClear()

    const p = {
      chatId: '123',
      range: 'week' as const,
      timeRange: {},
      cacheTtlSeconds: 60,
      limit: 10
    }

    const a = await getChatStats(p)
    const b = await getChatStats(p)

    expect(a.chatId).toBe('123')
    expect(b.chatId).toBe('123')
    expect(h.msg.getTopUsersByMessageCount).toHaveBeenCalledTimes(1)
    expect(h.msg.getChatAggregate).toHaveBeenCalledTimes(1)
    expect(h.users.getByIds).toHaveBeenCalledTimes(1)
  })
})
