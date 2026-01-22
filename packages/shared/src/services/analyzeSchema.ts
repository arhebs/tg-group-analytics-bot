import { z } from 'zod'
import { zodToJsonSchema } from 'zod-to-json-schema'
import type { SchemaUnion } from '@google/genai'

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

export const userAnalysisJsonSchema = zodToJsonSchema(userAnalysisSchema, {
  name: 'UserAnalysis'
})

export const userAnalysisResponseSchema = userAnalysisJsonSchema as unknown as SchemaUnion
