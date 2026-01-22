import type { Telegraf } from 'telegraf'

import type { AppConfig, UserAnalysis } from '@tg-analytics/shared'
import { ExternalServiceError, ValidationError, analyzeUser, MessageModel, migrateOnce } from '@tg-analytics/shared'

function formatAnalysis(a: UserAnalysis): string {
  const lines: string[] = []
  lines.push('User analysis:')
  lines.push('')
  lines.push(`Style: ${a.style}`)
  lines.push(`Sentiment: ${a.sentiment}`)
  lines.push(`Topics: ${a.topics.join(', ') || '-'}`)
  lines.push(`Avg message length: ${a.avgMessageLength}`)
  lines.push(`Active hours (UTC): ${a.activeHours.join(', ') || '-'}`)
  lines.push(`Sample size: ${a.sampleSize}`)
  lines.push(`Time window (days): ${a.timeWindowDays}`)
  lines.push('')
  lines.push(a.notes)
  return lines.join('\n')
}

export function registerAnalyzeHandler(bot: Telegraf, config: AppConfig): void {
  bot.command('analyze', async (ctx) => {
    if (!ctx.chat) return
    const chatType = ctx.chat.type
    if (chatType !== 'group' && chatType !== 'supergroup') {
      await ctx.reply('Analyze is only available in group chats.')
      return
    }

    const message = ctx.message
    if (!message || !('text' in message)) return

    const parts = message.text.trim().split(/\s+/g)
    const arg = parts[1]

    let processingMessageId: number | undefined

    try {
      await migrateOnce({ databaseUrl: config.databaseUrl })

      let userId: string | null = null
      let usernameForPrompt: string | undefined

      if (message.reply_to_message?.from && !message.reply_to_message.from.is_bot) {
        userId = String(message.reply_to_message.from.id)
        usernameForPrompt = message.reply_to_message.from.username
      } else if (arg && arg.startsWith('@')) {
        userId = await MessageModel.getMostRecentUserIdByUsernameInChat({
          chatId: String(ctx.chat.id),
          username: arg
        })
        usernameForPrompt = arg
      }

      if (!userId) {
        await ctx.reply('Reply to a user message or pass @username: /analyze @username')
        return
      }

      const processing = await ctx.reply('Crunching the numbers with Gemini... this may take a moment.')
      processingMessageId = processing.message_id

      const analysis = await analyzeUser({
        chatId: String(ctx.chat.id),
        userId,
        username: usernameForPrompt,
        messageLimit: config.analyzeMessageLimit,
        geminiApiKey: config.geminiApiKey,
        geminiModel: config.geminiModel
      })

      await ctx.reply(formatAnalysis(analysis))
    } catch (err: unknown) {
      console.error('analyze_failed', {
        updateId: ctx.update.update_id,
        error: err instanceof Error ? err.message : String(err)
      })

      if (err instanceof ValidationError) {
        await ctx.reply(`Analysis failed: ${err.message}`)
        return
      }

      if (err instanceof ExternalServiceError) {
        await ctx.reply('Analysis is temporarily unavailable. Please try again later.')
        return
      }

      await ctx.reply('Analysis failed due to an unexpected error. Please try again later.')
    } finally {
      if (processingMessageId) {
        try {
          await ctx.telegram.deleteMessage(ctx.chat.id, processingMessageId)
        } catch (err: unknown) {
          console.error('delete_processing_message_failed', {
            updateId: ctx.update.update_id,
            error: err instanceof Error ? err.message : String(err)
          })
        }
      }
    }
  })
}
