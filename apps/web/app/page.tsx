'use client'

import type { FormEvent } from 'react'
import { useMemo, useState } from 'react'

type ApiOk = {
  status: 'ok'
  chatId: string
  chatTitle: string | null
  userId: string
  analysis: unknown
}

type ApiErr = {
  status: 'error'
  error: string
}

type ApiResp = ApiOk | ApiErr

export default function Page() {
  const [username, setUsername] = useState('')
  const [loading, setLoading] = useState(false)
  const [resp, setResp] = useState<ApiResp | null>(null)

  const normalized = useMemo(() => username.trim(), [username])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    setResp(null)

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username: normalized })
      })

      const data = (await res.json()) as ApiResp
      setResp(data)
    } catch (err) {
      setResp({ status: 'error', error: err instanceof Error ? err.message : String(err) })
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="wrap">
      <section className="card">
        <header className="header">
          <h1 className="title">Telegram Group Analytics</h1>
          <p className="subtitle">
            Analyze a user you've already seen in your group history. Results are scoped to the most recent chat where
            their username was observed.
          </p>
        </header>

        <div className="content">
          <form onSubmit={onSubmit} className="row">
            <input
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="@username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
            />
            <button className="btn" type="submit" disabled={loading || normalized.length === 0}>
              {loading ? 'Analyzing…' : 'Analyze'}
            </button>
          </form>

          {resp && resp.status === 'error' && (
            <div className="panel error">
              <div className="mono">{resp.error}</div>
            </div>
          )}

          {resp && resp.status === 'ok' && (
            <div className="panel">
              <div className="muted">Chat</div>
              <div className="mono">{resp.chatTitle ?? '(no title)'} ({resp.chatId})</div>
              <div style={{ height: 10 }} />
              <div className="muted">User</div>
              <div className="mono">{resp.userId}</div>
              <div style={{ height: 10 }} />
              <div className="muted">Analysis (raw JSON)</div>
              <pre className="mono" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
                {JSON.stringify(resp.analysis, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </section>
    </main>
  )
}
