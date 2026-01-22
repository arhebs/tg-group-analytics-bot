import { z } from 'zod'
import type { Schema } from '@google/genai'
import { Type } from '@google/genai'

export const userAnalysisSchema = z.object({
  style: z.string(),
  topics: z.array(z.string()),
  avgMessageLength: z.number(),
  activeHours: z.array(z.string()),
  sentiment: z.enum(['positive', 'neutral', 'negative', 'mixed']),
  notes: z.string(),
  sampleSize: z.number(),
  timeWindowDays: z.number()
})

export type GeminiUserAnalysis = z.infer<typeof userAnalysisSchema>

export const userAnalysisResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    style: { type: Type.STRING },
    topics: { type: Type.ARRAY, items: { type: Type.STRING } },
    avgMessageLength: { type: Type.NUMBER },
    activeHours: { type: Type.ARRAY, items: { type: Type.STRING } },
    sentiment: { type: Type.STRING, enum: ['positive', 'neutral', 'negative', 'mixed'] },
    notes: { type: Type.STRING },
    sampleSize: { type: Type.NUMBER },
    timeWindowDays: { type: Type.NUMBER }
  },
  required: [
    'style',
    'topics',
    'avgMessageLength',
    'activeHours',
    'sentiment',
    'notes',
    'sampleSize',
    'timeWindowDays'
  ],
  propertyOrdering: [
    'style',
    'topics',
    'avgMessageLength',
    'activeHours',
    'sentiment',
    'notes',
    'sampleSize',
    'timeWindowDays'
  ]
}
