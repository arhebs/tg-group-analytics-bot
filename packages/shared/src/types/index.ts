export type UserAnalysis = {
  style: string
  topics: string[]
  avgMessageLength: number
  activeHours: string[]
  sentiment: 'positive' | 'neutral' | 'negative' | 'mixed'
  notes: string
  sampleSize: number
  timeWindowDays: number
}
