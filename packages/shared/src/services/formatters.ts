import type { ChatStats } from './statsService.js'

function displayName(u: { username: string | null; firstName: string; lastName: string | null }): string {
  if (u.username) return `@${u.username.replace(/^@/, '')}`
  const last = u.lastName ? ` ${u.lastName}` : ''
  return `${u.firstName}${last}`
}

export function formatChatStats(stats: ChatStats): string {
  const lines: string[] = []
  lines.push(`Chat stats (${stats.range}):`)
  lines.push('')

  if (stats.topTalkers.length === 0) {
    lines.push('No data yet.')
    return lines.join('\n')
  }

  for (const [idx, t] of stats.topTalkers.entries()) {
    lines.push(`${idx + 1}. ${displayName(t)} - ${t.messageCount} messages`)
  }

  lines.push('')
  lines.push(`Total: ${stats.totalMessages} messages from ${stats.totalUsers} users`)
  return lines.join('\n')
}
