import type { Telegraf } from 'telegraf'

import { ChatModel, ChatUserModel, MessageModel, UserModel } from '@tg-analytics/shared'

export function registerIngestHandler(bot: Telegraf): void {
  bot.on('text', async (ctx, next) => {
    if (ctx.from?.is_bot === true) return
    if (!ctx.chat) return

    const chatType = ctx.chat.type
    if (chatType !== 'group' && chatType !== 'supergroup') return

    const msg = ctx.message
    if (!('text' in msg)) return

    // Don't treat commands as chat content (but allow command handlers to run).
    const firstEntity = msg.entities?.[0]
    if (firstEntity?.type === 'bot_command' && firstEntity.offset === 0) {
      await next()
      return
    }

    const chatId = String(ctx.chat.id)
    const userId = String(ctx.from.id)
    const messageId = String(msg.message_id)
    const messageDate = new Date(msg.date * 1000)

    await ChatModel.upsert({
      chatId,
      type: chatType,
      title: 'title' in ctx.chat ? ctx.chat.title ?? null : null
    })

    await UserModel.upsert({
      userId,
      isBot: false,
      username: ctx.from.username ?? null,
      firstName: ctx.from.first_name,
      lastName: ctx.from.last_name ?? null
    })

    await MessageModel.insertMessage({
      chatId,
      messageId,
      userId,
      text: msg.text,
      messageDate
    })

    await ChatUserModel.upsertAndIncrement({
      chatId,
      userId,
      seenAt: messageDate,
      incrementBy: 1
    })

    await next()
  })
}
