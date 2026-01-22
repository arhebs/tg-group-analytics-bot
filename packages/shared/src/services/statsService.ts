import { getJson, setJson } from '../redis/cache.js'
import { getRedis } from '../redis/client.js'
import { MessageModel } from '../models/MessageModel.js'
import { UserModel } from '../models/UserModel.js'
import type { TimeRange } from '../models/MessageModel.js'

export type StatsRangeKey = 'day' | 'week' | 'month' | 'all'

export type TopTalker = {
  userId: string
  username: string | null
  firstName: string
  lastName: string | null
  messageCount: string
}

export type ChatStats = {
  chatId: string
  range: StatsRangeKey
  totalMessages: string
  totalUsers: string
  topTalkers: TopTalker[]
}

export function statsCacheKey(params: { chatId: string; range: StatsRangeKey }): string {
  return `stats:v1:${params.chatId}:${params.range}`
}

export async function getChatStats(params: {
  chatId: string
  range: StatsRangeKey
  timeRange: TimeRange
  cacheTtlSeconds: number
  limit?: number
}): Promise<ChatStats> {
  const redis = getRedis()
  const key = statsCacheKey({ chatId: params.chatId, range: params.range })

  const cached = await getJson<ChatStats>(redis, key)
  if (cached) return cached

  const limit = params.limit ?? 10
  const top = await MessageModel.getTopUsersByMessageCount({
    chatId: params.chatId,
    range: params.timeRange,
    limit
  })

  const aggregate = await MessageModel.getChatAggregate({ chatId: params.chatId, range: params.timeRange })
  const users = await UserModel.getByIds(top.map((r) => r.userId))
  const userMap = new Map(users.map((u) => [u.userId, u]))

  const topTalkers: TopTalker[] = top.map((r) => {
    const u = userMap.get(r.userId)
    return {
      userId: r.userId,
      username: u?.username ?? null,
      firstName: u?.firstName ?? 'Unknown',
      lastName: u?.lastName ?? null,
      messageCount: r.messageCount
    }
  })

  const result: ChatStats = {
    chatId: params.chatId,
    range: params.range,
    totalMessages: aggregate.totalMessages,
    totalUsers: aggregate.totalUsers,
    topTalkers
  }

  await setJson(redis, key, result, params.cacheTtlSeconds)
  return result
}
