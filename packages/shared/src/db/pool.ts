import { Pool } from 'pg'

let poolSingleton: Pool | null = null

export function getPool(databaseUrl?: string): Pool {
  if (poolSingleton) return poolSingleton

  const url = databaseUrl ?? process.env.DATABASE_URL
  if (!url) throw new Error('Missing DATABASE_URL')

  poolSingleton = new Pool({
    connectionString: url
  })

  return poolSingleton
}

export async function closePool(): Promise<void> {
  if (!poolSingleton) return
  await poolSingleton.end()
  poolSingleton = null
}
