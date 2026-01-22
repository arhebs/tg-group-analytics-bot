import { Markup } from 'telegraf'
import type { InlineKeyboardMarkup } from 'telegraf/types'

export type StatsRangeKey = 'day' | 'week' | 'month' | 'all'

export function rangeKeyboard(current: StatsRangeKey): InlineKeyboardMarkup {
  const ranges: Array<{ key: StatsRangeKey; label: string }> = [
    { key: 'day', label: 'Day' },
    { key: 'week', label: 'Week' },
    { key: 'month', label: 'Month' },
    { key: 'all', label: 'All' }
  ]

  const rangeButtons = ranges.map((r) =>
    Markup.button.callback(r.key === current ? `• ${r.label}` : r.label, `s:${r.key}`)
  )

  return Markup.inlineKeyboard([rangeButtons, [Markup.button.callback('Users', `sp:${current}:0`)]])
    .reply_markup
}

export function forgetMeKeyboard(): InlineKeyboardMarkup {
  return Markup.inlineKeyboard([[Markup.button.callback('Confirm forget me', 'fm:confirm')]]).reply_markup
}

export function userPickerKeyboard(params: {
  range: StatsRangeKey
  page: number
  users: Array<{ userId: string; label: string }>
  hasNext: boolean
}): InlineKeyboardMarkup {
  const rows = params.users.map((u) => [Markup.button.callback(u.label, `su:${params.range}:${u.userId}`)])

  const nav: Array<ReturnType<typeof Markup.button.callback>> = []
  if (params.page > 0) nav.push(Markup.button.callback('Prev', `sp:${params.range}:${params.page - 1}`))
  nav.push(Markup.button.callback('Back', `s:${params.range}`))
  if (params.hasNext) nav.push(Markup.button.callback('Next', `sp:${params.range}:${params.page + 1}`))

  rows.push(nav)
  return Markup.inlineKeyboard(rows).reply_markup
}

export function userDetailKeyboard(params: {
  range: StatsRangeKey
  page: number
}): InlineKeyboardMarkup {
  return Markup.inlineKeyboard([
    [Markup.button.callback('Back to users', `sp:${params.range}:${params.page}`)],
    [Markup.button.callback('Back to stats', `s:${params.range}`)]
  ]).reply_markup
}
