import path from 'node:path'
import { fileURLToPath } from 'node:url'

import dotenv from 'dotenv'

import { closePool, closeRedis, loadConfig, migrateOnce } from '@tg-analytics/shared'

import { buildBot } from './bot.js'

function loadRootEnv(): void {
  const here = path.dirname(fileURLToPath(import.meta.url))
  const root = path.resolve(here, '../../..')
  dotenv.config({ path: path.join(root, '.env') })
}

async function main(): Promise<void> {
  loadRootEnv()

  const config = loadConfig()
  await migrateOnce({ databaseUrl: config.databaseUrl })

  const bot = buildBot(config)
  await bot.launch()

  // eslint-disable-next-line no-console
  console.log('bot_started')

  const shutdown = async (signal: string) => {
    // eslint-disable-next-line no-console
    console.log('bot_stopping', { signal })
    bot.stop(signal)
    await Promise.all([closeRedis(), closePool()])
  }

  process.once('SIGINT', () => void shutdown('SIGINT'))
  process.once('SIGTERM', () => void shutdown('SIGTERM'))
}

void main()
