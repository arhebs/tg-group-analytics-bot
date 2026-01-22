import type { Telegraf } from 'telegraf'

import type { AppConfig } from '@tg-analytics/shared'
import { ChatUserModel, MessageModel, getRedis } from '@tg-analytics/shared'

import { forgetMeKeyboard } from './keyboards.js'

async function invalidateChatStatsCache(chatId: string): Promise<void> {
  const redis = getRedis()
  await redis.del(
    `stats:v1:${chatId}:day`,
    `stats:v1:${chatId}:week`,
    `stats:v1:${chatId}:month`,
    `stats:v1:${chatId}:all`
  )
}

export function registerForgetMeHandler(bot: Telegraf, _config: AppConfig): void {
  bot.command('forgetme', async (ctx) => {
    if (!ctx.chat || !ctx.from) return
    const chatType = ctx.chat.type
    if (chatType !== 'group' && chatType !== 'supergroup') {
      await ctx.reply('This command is only available in group chats.')
      return
    }

    await ctx.reply('This will delete your stored messages for this chat. Confirm?', {
      reply_markup: forgetMeKeyboard()
    })
  })

  bot.action('fm:confirm', async (ctx) => {
    await ctx.answerCbQuery()
    if (!ctx.chat || !ctx.from) return

    const chatId = String(ctx.chat.id)
    const userId = String(ctx.from.id)

    const deleted = await MessageModel.deleteMessagesByUser({ chatId, userId })
    await ChatUserModel.deleteForUser({ chatId, userId })
    await invalidateChatStatsCache(chatId)

    await ctx.editMessageText(`Deleted ${deleted} messages for you in this chat.`)
  })
}
