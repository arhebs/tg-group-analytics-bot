import type { TimeRange } from '../models/MessageModel.js'

export type TimeRangeKey = 'day' | 'week' | 'month' | 'all'

function startOfUtcDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0))
}

export function getTimeRangeUtc(key: TimeRangeKey): TimeRange {
  const now = new Date()

  if (key === 'all') return {}

  if (key === 'day') {
    const from = startOfUtcDay(now)
    return { from, to: now }
  }

  if (key === 'week') {
    const from = new Date(now)
    from.setUTCDate(from.getUTCDate() - 7)
    return { from, to: now }
  }

  const from = new Date(now)
  from.setUTCMonth(from.getUTCMonth() - 1)
  return { from, to: now }
}
