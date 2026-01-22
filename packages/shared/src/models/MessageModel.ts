import { getPool } from '../db/pool.js'

export type MessageInsert = {
  chatId: string
  messageId: string
  userId: string
  text: string
  messageDate: Date
}

export type TimeRange = {
  from?: Date
  to?: Date
}

export type TopUserRow = {
  userId: string
  messageCount: string
}

export type LastMessageRow = {
  text: string
  messageDate: Date
}

export type ChatAggregateRow = {
  totalMessages: string
  totalUsers: string
}

export type MostRecentUsernameHit = {
  chatId: string
  chatTitle: string | null
  userId: string
}

export class MessageModel {
  static async insertMessage(msg: MessageInsert): Promise<void> {
    const pool = getPool()
    await pool.query(
      `
      INSERT INTO messages (chat_id, message_id, user_id, text, message_date)
      VALUES ($1::bigint, $2::bigint, $3::bigint, $4::text, $5::timestamptz)
      ON CONFLICT (chat_id, message_id) DO NOTHING;
      `,
      [msg.chatId, msg.messageId, msg.userId, msg.text, msg.messageDate]
    )
  }

  static async getTopUsersByMessageCount(params: {
    chatId: string
    range?: TimeRange
    limit: number
  }): Promise<TopUserRow[]> {
    return MessageModel.getTopUsersByMessageCountPaged({
      chatId: params.chatId,
      range: params.range,
      limit: params.limit,
      offset: 0
    })
  }

  static async getTopUsersByMessageCountPaged(params: {
    chatId: string
    range?: TimeRange
    limit: number
    offset: number
  }): Promise<TopUserRow[]> {
    const pool = getPool()
    const from = params.range?.from ?? null
    const to = params.range?.to ?? null

    const res = await pool.query<TopUserRow>(
      `
      SELECT user_id::text AS "userId", COUNT(*)::bigint::text AS "messageCount"
      FROM messages
      WHERE chat_id = $1::bigint
        AND ($2::timestamptz IS NULL OR message_date >= $2::timestamptz)
        AND ($3::timestamptz IS NULL OR message_date <  $3::timestamptz)
      GROUP BY user_id
      ORDER BY COUNT(*) DESC
      LIMIT $4::int
      OFFSET $5::int;
      `,
      [params.chatId, from, to, params.limit, params.offset]
    )

    return res.rows
  }

  static async getLastMessagesByUser(params: {
    chatId: string
    userId: string
    limit: number
    range?: TimeRange
  }): Promise<LastMessageRow[]> {
    const pool = getPool()
    const from = params.range?.from ?? null
    const to = params.range?.to ?? null
    const res = await pool.query<LastMessageRow>(
      `
      SELECT text, message_date AS "messageDate"
      FROM messages
      WHERE chat_id = $1::bigint
        AND user_id = $2::bigint
        AND ($4::timestamptz IS NULL OR message_date >= $4::timestamptz)
        AND ($5::timestamptz IS NULL OR message_date <  $5::timestamptz)
      ORDER BY message_date DESC, message_id DESC
      LIMIT $3::int;
      `,
      [params.chatId, params.userId, params.limit, from, to]
    )

    return res.rows
  }

  static async getUserMessageCount(params: { chatId: string; userId: string; range?: TimeRange }): Promise<string> {
    const pool = getPool()
    const from = params.range?.from ?? null
    const to = params.range?.to ?? null

    const res = await pool.query<{ messageCount: string }>(
      `
      SELECT COUNT(*)::bigint::text AS "messageCount"
      FROM messages
      WHERE chat_id = $1::bigint
        AND user_id = $2::bigint
        AND ($3::timestamptz IS NULL OR message_date >= $3::timestamptz)
        AND ($4::timestamptz IS NULL OR message_date <  $4::timestamptz);
      `,
      [params.chatId, params.userId, from, to]
    )

    return res.rows[0]?.messageCount ?? '0'
  }

  static async getMostRecentUserIdByUsernameInChat(params: {
    chatId: string
    username: string
  }): Promise<string | null> {
    const pool = getPool()
    const uname = params.username.replace(/^@/, '')

    const res = await pool.query<{ userId: string }>(
      `
      SELECT m.user_id::text AS "userId"
      FROM messages m
      JOIN users u ON u.user_id = m.user_id
      WHERE m.chat_id = $1::bigint
        AND u.username IS NOT NULL
        AND lower(u.username) = lower($2::text)
      ORDER BY m.message_date DESC, m.message_id DESC
      LIMIT 1;
      `,
      [params.chatId, uname]
    )

    return res.rows[0]?.userId ?? null
  }

  static async getMostRecentChatByUsername(params: { username: string }): Promise<MostRecentUsernameHit | null> {
    const pool = getPool()
    const uname = params.username.replace(/^@/, '')

    const res = await pool.query<MostRecentUsernameHit>(
      `
      SELECT
        m.chat_id::text AS "chatId",
        c.title AS "chatTitle",
        m.user_id::text AS "userId"
      FROM messages m
      JOIN users u ON u.user_id = m.user_id
      JOIN chats c ON c.chat_id = m.chat_id
      WHERE u.username IS NOT NULL
        AND lower(u.username) = lower($1::text)
      ORDER BY m.message_date DESC, m.message_id DESC
      LIMIT 1;
      `,
      [uname]
    )

    return res.rows[0] ?? null
  }

  static async getChatAggregate(params: { chatId: string; range?: TimeRange }): Promise<ChatAggregateRow> {
    const pool = getPool()
    const from = params.range?.from ?? null
    const to = params.range?.to ?? null

    const res = await pool.query<ChatAggregateRow>(
      `
      SELECT
        COUNT(*)::bigint::text AS "totalMessages",
        COUNT(DISTINCT user_id)::bigint::text AS "totalUsers"
      FROM messages
      WHERE chat_id = $1::bigint
        AND ($2::timestamptz IS NULL OR message_date >= $2::timestamptz)
        AND ($3::timestamptz IS NULL OR message_date <  $3::timestamptz);
      `,
      [params.chatId, from, to]
    )

    return res.rows[0] ?? { totalMessages: '0', totalUsers: '0' }
  }

  static async deleteMessagesByUser(params: { chatId: string; userId: string }): Promise<number> {
    const pool = getPool()
    const res = await pool.query(
      'DELETE FROM messages WHERE chat_id = $1::bigint AND user_id = $2::bigint',
      [params.chatId, params.userId]
    )
    return res.rowCount ?? 0
  }
}
