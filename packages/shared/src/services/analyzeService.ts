import { ValidationError } from '../errors.js'
import { MessageModel } from '../models/MessageModel.js'
import type { UserAnalysis } from '../types/index.js'

import { GeminiClient } from './geminiClient.js'
import { userAnalysisResponseSchema, userAnalysisSchema } from './analyzeSchema.js'

function formatMessageLine(m: { messageDate: Date; text: string }): string {
  const iso = m.messageDate.toISOString()
  const cleaned = m.text.replace(/\s+/g, ' ').trim()
  const truncated = cleaned.length > 500 ? cleaned.slice(0, 500) : cleaned
  return `[${iso}] ${truncated}`
}

function buildPrompt(params: {
  username?: string
  sample: Array<{ messageDate: Date; text: string }>
}): string {
  const header = params.username ? `Analyze user ${params.username}.` : 'Analyze this user.'
  const lines = params.sample.map(formatMessageLine).join('\n')

  return [
    header,
    'Return JSON only, matching the provided schema.',
    'Messages (newest first):',
    lines
  ].join('\n\n')
}

export async function analyzeUser(params: {
  chatId: string
  userId: string
  username?: string
  messageLimit: number
  geminiApiKey: string
  geminiModel: string
}): Promise<UserAnalysis> {
  if (params.messageLimit <= 0) throw new ValidationError('messageLimit must be > 0')

  const messages = await MessageModel.getLastMessagesByUser({
    chatId: params.chatId,
    userId: params.userId,
    limit: params.messageLimit
  })

  if (messages.length === 0) throw new ValidationError('No messages found for user')

  const prompt = buildPrompt({ username: params.username, sample: messages })
  const gemini = new GeminiClient({ apiKey: params.geminiApiKey, model: params.geminiModel })

  const raw = await gemini.generateJson<unknown>({
    prompt,
    jsonSchema: userAnalysisResponseSchema
  })

  const parsed = userAnalysisSchema.parse(raw)
  return parsed
}
