export type AppConfig = {
  botToken: string
  databaseUrl: string
  redisUrl: string
  cacheTtlSeconds: number
  geminiApiKey: string
  geminiModel: string
  analyzeMessageLimit: number
  webRateLimitWindowSeconds: number
  webRateLimitMax: number
}

export type WebConfig = {
  databaseUrl: string
  redisUrl: string
  cacheTtlSeconds: number
  geminiApiKey: string
  geminiModel: string
  analyzeMessageLimit: number
  webRateLimitWindowSeconds: number
  webRateLimitMax: number
}

function requireEnv(key: string): string {
  const val = process.env[key]
  if (!val) throw new Error(`Missing required env var: ${key}`)
  return val
}

function parseIntEnv(key: string, fallback: number): number {
  const raw = process.env[key]
  if (!raw) return fallback
  const parsed = Number.parseInt(raw, 10)
  if (!Number.isFinite(parsed)) throw new Error(`Invalid integer env var: ${key}`)
  return parsed
}

export function loadConfig(): AppConfig {
  return {
    botToken: requireEnv('BOT_TOKEN'),
    databaseUrl: requireEnv('DATABASE_URL'),
    redisUrl: requireEnv('REDIS_URL'),
    cacheTtlSeconds: parseIntEnv('CACHE_TTL_SECONDS', 1200),
    geminiApiKey: requireEnv('GEMINI_API_KEY'),
    geminiModel: requireEnv('GEMINI_MODEL'),
    analyzeMessageLimit: parseIntEnv('ANALYZE_MESSAGE_LIMIT', 80),
    webRateLimitWindowSeconds: parseIntEnv('WEB_RATE_LIMIT_WINDOW_SECONDS', 60),
    webRateLimitMax: parseIntEnv('WEB_RATE_LIMIT_MAX', 10)
  }
}

export function loadWebConfig(): WebConfig {
  return {
    databaseUrl: requireEnv('DATABASE_URL'),
    redisUrl: requireEnv('REDIS_URL'),
    cacheTtlSeconds: parseIntEnv('CACHE_TTL_SECONDS', 1200),
    geminiApiKey: requireEnv('GEMINI_API_KEY'),
    geminiModel: requireEnv('GEMINI_MODEL'),
    analyzeMessageLimit: parseIntEnv('ANALYZE_MESSAGE_LIMIT', 80),
    webRateLimitWindowSeconds: parseIntEnv('WEB_RATE_LIMIT_WINDOW_SECONDS', 60),
    webRateLimitMax: parseIntEnv('WEB_RATE_LIMIT_MAX', 10)
  }
}
