import { describe, expect, test, vi } from 'vitest'

import { getTimeRangeUtc } from '../timeRanges.js'

describe('getTimeRangeUtc', () => {
  test('all returns empty range', () => {
    expect(getTimeRangeUtc('all')).toEqual({})
  })

  test('day starts at UTC midnight', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-22T12:34:56.789Z'))

    const r = getTimeRangeUtc('day')
    expect(r.from?.toISOString()).toBe('2026-01-22T00:00:00.000Z')
    expect(r.to?.toISOString()).toBe('2026-01-22T12:34:56.789Z')

    vi.useRealTimers()
  })
})
