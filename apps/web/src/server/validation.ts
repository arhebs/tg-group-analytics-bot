import { z } from 'zod'

export const analyzeRequestSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^@?[a-zA-Z0-9_]{5,32}$/, 'Invalid username')
})

export type AnalyzeRequest = z.infer<typeof analyzeRequestSchema>
