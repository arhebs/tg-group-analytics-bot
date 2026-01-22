import { promises as fs } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import type { Pool, PoolClient } from 'pg'

import { getPool } from './pool.js'

type Migration = {
  id: string
  sql: string
}

let migrateOncePromise: Promise<void> | null = null

function migrationsDir(): string {
  const here = path.dirname(fileURLToPath(import.meta.url))
  return path.resolve(here, '../../migrations')
}

async function readMigrations(): Promise<Migration[]> {
  const dir = migrationsDir()
  const entries = await fs.readdir(dir, { withFileTypes: true })

  const files = entries
    .filter((e) => e.isFile() && e.name.endsWith('.sql'))
    .map((e) => e.name)
    .sort((a, b) => a.localeCompare(b))

  const migrations: Migration[] = []
  for (const file of files) {
    const sql = await fs.readFile(path.join(dir, file), 'utf8')
    migrations.push({ id: file, sql })
  }

  return migrations
}

async function ensureMigrationsTable(client: Pool | PoolClient): Promise<void> {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `)
}

async function appliedMigrationIds(client: Pool | PoolClient): Promise<Set<string>> {
  const res = await client.query<{ id: string }>('SELECT id FROM schema_migrations ORDER BY id ASC')
  return new Set(res.rows.map((r) => r.id))
}

export async function migrate(opts?: { databaseUrl?: string }): Promise<void> {
  const pool = getPool(opts?.databaseUrl)

  // Cross-process guard: one migrator at a time.
  // This avoids concurrent CREATE INDEX / DDL races when bot+web start together.
  const lockKey = 9_427_002_317
  const client = await pool.connect()
  try {
    await client.query('SELECT pg_advisory_lock($1)', [lockKey])

     await ensureMigrationsTable(client)

    const alreadyApplied = await appliedMigrationIds(client)
    const migrations = await readMigrations()

    for (const m of migrations) {
      if (alreadyApplied.has(m.id)) continue
      await client.query('BEGIN')
      try {
        await client.query(m.sql)
        await client.query('INSERT INTO schema_migrations (id) VALUES ($1)', [m.id])
        await client.query('COMMIT')
      } catch (e) {
        await client.query('ROLLBACK')
        throw e
      }
    }
  } finally {
    try {
      await client.query('SELECT pg_advisory_unlock($1)', [lockKey])
    } finally {
      client.release()
    }
  }
}

export function migrateOnce(opts?: { databaseUrl?: string }): Promise<void> {
  migrateOncePromise ??= migrate(opts)
  return migrateOncePromise
}
