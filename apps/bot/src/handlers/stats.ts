import type { Telegraf } from 'telegraf'

import type { AppConfig } from '@tg-analytics/shared'
import { formatChatStats, getChatStats, getTimeRangeUtc, MessageModel, UserModel } from '@tg-analytics/shared'

import { rangeKeyboard, userDetailKeyboard, userPickerKeyboard } from './keyboards.js'
import type { StatsRangeKey } from './keyboards.js'

function isStatsRangeKey(x: string): x is StatsRangeKey {
  return x === 'day' || x === 'week' || x === 'month' || x === 'all'
}

function displayName(u: { username?: string | null; firstName: string; lastName?: string | null }): string {
  if (u.username) return `@${u.username.replace(/^@/, '')}`
  const last = u.lastName ? ` ${u.lastName}` : ''
  return `${u.firstName}${last}`
}

export function registerStatsHandlers(bot: Telegraf, config: AppConfig): void {
  bot.command('stats', async (ctx) => {
    if (!ctx.chat) return
    const chatType = ctx.chat.type
    if (chatType !== 'group' && chatType !== 'supergroup') {
      await ctx.reply('Stats are only available in group chats.')
      return
    }

    const range: StatsRangeKey = 'week'
    const stats = await getChatStats({
      chatId: String(ctx.chat.id),
      range,
      timeRange: getTimeRangeUtc(range),
      cacheTtlSeconds: config.cacheTtlSeconds
    })

    await ctx.reply(formatChatStats(stats), {
      reply_markup: rangeKeyboard(range)
    })
  })

  bot.action(/^s:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery()
    if (!ctx.chat) return

    const match = ctx.match as RegExpExecArray
    const rawRange = match[1] ?? ''
    if (!isStatsRangeKey(rawRange)) return

    const range = rawRange
    const stats = await getChatStats({
      chatId: String(ctx.chat.id),
      range,
      timeRange: getTimeRangeUtc(range),
      cacheTtlSeconds: config.cacheTtlSeconds
    })

    await ctx.editMessageText(formatChatStats(stats), {
      reply_markup: rangeKeyboard(range)
    })
  })

  bot.action(/^sp:(.+?):(\d+)$/, async (ctx) => {
    await ctx.answerCbQuery()
    if (!ctx.chat) return

    const match = ctx.match as RegExpExecArray
    const rawRange = match[1] ?? ''
    const page = Number.parseInt(match[2] ?? '0', 10)
    if (!isStatsRangeKey(rawRange)) return
    if (!Number.isFinite(page) || page < 0) return

    const range = rawRange
    const pageSize = 8
    const offset = page * pageSize
    const timeRange = getTimeRangeUtc(range)

    const rows = await MessageModel.getTopUsersByMessageCountPaged({
      chatId: String(ctx.chat.id),
      range: timeRange,
      limit: pageSize + 1,
      offset
    })

    const hasNext = rows.length > pageSize
    const pageRows = rows.slice(0, pageSize)
    const users = await UserModel.getByIds(pageRows.map((r) => r.userId))
    const userMap = new Map(users.map((u) => [u.userId, u]))

    const buttons = pageRows.map((r) => {
      const u = userMap.get(r.userId)
      const label = u ? displayName(u) : r.userId
      return { userId: r.userId, label: label.slice(0, 50) }
    })

    await ctx.editMessageText('Pick a user:', {
      reply_markup: userPickerKeyboard({ range, page, users: buttons, hasNext })
    })
  })

  bot.action(/^su:(.+?):(\d+)$/, async (ctx) => {
    await ctx.answerCbQuery()
    if (!ctx.chat) return

    const match = ctx.match as RegExpExecArray
    const rawRange = match[1] ?? ''
    const userId = match[2] ?? ''
    if (!isStatsRangeKey(rawRange)) return

    const range = rawRange
    const timeRange = getTimeRangeUtc(range)

    const user = (await UserModel.getByIds([userId]))[0]
    const name = user ? displayName(user) : userId

    const count = await MessageModel.getUserMessageCount({
      chatId: String(ctx.chat.id),
      userId,
      range: timeRange
    })

    const recent = await MessageModel.getLastMessagesByUser({
      chatId: String(ctx.chat.id),
      userId,
      range: timeRange,
      limit: 5
    })

    const lines: string[] = []
    lines.push(`${name}: ${count} messages (${range})`)
    lines.push('')
    if (recent.length === 0) {
      lines.push('No recent messages in this range.')
    } else {
      for (const m of recent) {
        const cleaned = m.text.replace(/\s+/g, ' ').trim()
        lines.push(`- ${cleaned.slice(0, 120)}`)
      }
    }

    // We can't reliably know the current page here without encoding it; default to page 0.
    await ctx.editMessageText(lines.join('\n'), {
      reply_markup: userDetailKeyboard({ range, page: 0 })
    })
  })
}
