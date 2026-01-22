import { headers } from 'next/headers'
import { NextResponse } from 'next/server'

import { analyzeUser, fixedWindowRateLimit, getRedis, loadWebConfig, migrateOnce, MessageModel } from '@tg-analytics/shared'
import { ExternalServiceError, ValidationError } from '@tg-analytics/shared'

import { getClientIp } from '../../../src/server/ip'
import { analyzeRequestSchema } from '../../../src/server/validation'

export const runtime = 'nodejs'

export async function POST(req: Request) {
  const config = loadWebConfig()
  await migrateOnce({ databaseUrl: config.databaseUrl })

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ status: 'error', error: 'Invalid JSON' }, { status: 400 })
  }

  const parsed = analyzeRequestSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { status: 'error', error: parsed.error.issues[0]?.message ?? 'Invalid request' },
      { status: 400 }
    )
  }

  const h = await headers()
  const ip = getClientIp(h)
  const redis = getRedis(config.redisUrl)

  const rl = await fixedWindowRateLimit({
    redis,
    key: `web:analyze:v1:${ip}`,
    windowSeconds: config.webRateLimitWindowSeconds,
    limit: config.webRateLimitMax
  })

  if (!rl.allowed) {
    return NextResponse.json(
      { status: 'error', error: 'Rate limited' },
      {
        status: 429,
        headers: {
          'Retry-After': String(rl.retryAfterSeconds)
        }
      }
    )
  }

  const hit = await MessageModel.getMostRecentChatByUsername({ username: parsed.data.username })
  if (!hit) {
    return NextResponse.json(
      { status: 'error', error: 'User not found in stored history. Try after the bot sees them in a chat.' },
      { status: 404 }
    )
  }

  try {
    const analysis = await analyzeUser({
      chatId: hit.chatId,
      userId: hit.userId,
      username: parsed.data.username,
      messageLimit: config.analyzeMessageLimit,
      geminiApiKey: config.geminiApiKey,
      geminiModel: config.geminiModel
    })

    return NextResponse.json({
      status: 'ok',
      chatId: hit.chatId,
      chatTitle: hit.chatTitle,
      userId: hit.userId,
      analysis
    })
  } catch (e) {
    console.error('api_analyze_failed', {
      error: e instanceof Error ? e.message : String(e)
    })

    if (e instanceof ValidationError) {
      return NextResponse.json({ status: 'error', error: e.message }, { status: 400 })
    }

    if (e instanceof ExternalServiceError) {
      return NextResponse.json(
        { status: 'error', error: 'Analysis service is temporarily unavailable. Please try again later.' },
        { status: 502 }
      )
    }

    return NextResponse.json({ status: 'error', error: 'Internal error' }, { status: 500 })
  }
}
