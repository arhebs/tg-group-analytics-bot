import { Telegraf } from 'telegraf'
import type { Context } from 'telegraf'

import type { AppConfig } from '@tg-analytics/shared'

import { registerIngestHandler } from './handlers/ingest.js'
import { registerStatsHandlers } from './handlers/stats.js'
import { registerAnalyzeHandler } from './handlers/analyze.js'
import { registerForgetMeHandler } from './handlers/forgetme.js'

export function buildBot(config: AppConfig): Telegraf {
  const bot = new Telegraf(config.botToken)

  bot.catch((err: unknown, ctx: Context) => {
    // Avoid logging message text; only log basic context.
    console.error('telegraf_error', {
      updateId: ctx.update.update_id,
      error: err instanceof Error ? err.message : String(err)
    })
  })

  registerIngestHandler(bot)
  registerStatsHandlers(bot, config)
  registerAnalyzeHandler(bot, config)
  registerForgetMeHandler(bot, config)

  return bot
}
