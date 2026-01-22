import { describe, expect, test, vi } from 'vitest'

import { analyzeUser } from '../analyzeService.js'

vi.mock('../geminiClient.js', () => {
  return {
    GeminiClient: class {
      async generateJson() {
        return {
          style: 'concise',
          topics: ['math'],
          avgMessageLength: 4,
          activeHours: ['12'],
          sentiment: 'neutral',
          notes: 'ok',
          sampleSize: 1,
          timeWindowDays: 7
        }
      }
    }
  }
})

vi.mock('../../models/MessageModel.js', () => {
  return {
    MessageModel: {
      async getLastMessagesByUser() {
        return [{ text: 'hello', messageDate: new Date('2026-01-22T00:00:00.000Z') }]
      }
    }
  }
})

describe('analyzeUser', () => {
  test('returns parsed analysis', async () => {
    const res = await analyzeUser({
      chatId: '1',
      userId: '2',
      messageLimit: 1,
      geminiApiKey: 'x',
      geminiModel: 'models/gemini-2.5-flash'
    })

    expect(res.sentiment).toBe('neutral')
    expect(res.topics).toEqual(['math'])
  })
})
