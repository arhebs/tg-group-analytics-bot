import { GoogleGenAI } from '@google/genai'
import type { Schema } from '@google/genai'

import { ExternalServiceError } from '../errors.js'

type GeminiClientOptions = {
  apiKey: string
  model: string
  maxAttempts?: number
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function isRetriableError(e: unknown): { retryAfterMs?: number } | null {
  if (!e || typeof e !== 'object') return null

  const maybeAny = e as {
    status?: unknown
    message?: unknown
    response?: unknown
    code?: unknown
    cause?: unknown
  }
  const status = typeof maybeAny.status === 'number' ? maybeAny.status : undefined
  if (status === 429) return {}
  if (status && status >= 500) return {}

  // Fallback: some environments surface status inside response.
  const resp = maybeAny.response as { status?: unknown } | undefined
  const respStatus = resp && typeof resp.status === 'number' ? resp.status : undefined
  if (respStatus === 429) return {}
  if (respStatus && respStatus >= 500) return {}

  const msg = typeof maybeAny.message === 'string' ? maybeAny.message : ''
  if (msg.includes('429') || msg.toLowerCase().includes('rate limit')) return {}

  // Network/transient failures (undici / fetch)
  const code = typeof maybeAny.code === 'string' ? maybeAny.code : undefined
  const cause = maybeAny.cause as { code?: unknown; message?: unknown } | undefined
  const causeCode = cause && typeof cause.code === 'string' ? cause.code : undefined
  const netCode = code ?? causeCode

  if (
    netCode === 'ECONNRESET' ||
    netCode === 'ETIMEDOUT' ||
    netCode === 'EAI_AGAIN' ||
    netCode === 'ENOTFOUND' ||
    netCode === 'ECONNREFUSED'
  ) {
    return {}
  }

  if (msg.toLowerCase().includes('fetch failed')) return {}
  return null
}

export class GeminiClient {
  private readonly ai: GoogleGenAI
  private readonly model: string
  private readonly maxAttempts: number

  constructor(opts: GeminiClientOptions) {
    this.ai = new GoogleGenAI({ apiKey: opts.apiKey })
    this.model = opts.model
    this.maxAttempts = opts.maxAttempts ?? 5
  }

  async generateJson<T>(params: { prompt: string; responseSchema: Schema }): Promise<T> {
    let attempt = 0
    let backoffMs = 500

    while (true) {
      attempt += 1
      try {
        const res = await this.ai.models.generateContent({
          model: this.model,
          contents: params.prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: params.responseSchema
          }
        })

        const text = res.text
        if (!text) throw new ExternalServiceError('Gemini returned empty response text')
        return JSON.parse(text) as T
      } catch (e) {
        const retriable = isRetriableError(e)
        if (!retriable || attempt >= this.maxAttempts) {
          const msg = e instanceof Error ? e.message : String(e)
          throw new ExternalServiceError(`Gemini request failed: ${msg}`)
        }

        await sleep(backoffMs)
        backoffMs = Math.min(10_000, Math.floor(backoffMs * 1.8))
      }
    }
  }
}
