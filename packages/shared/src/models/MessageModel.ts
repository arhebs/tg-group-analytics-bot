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
      LIMIT $4::int;
      `,
      [params.chatId, from, to, params.limit]
    )

    return res.rows
  }

  static async getLastMessagesByUser(params: {
    chatId: string
    userId: string
    limit: number
  }): Promise<LastMessageRow[]> {
    const pool = getPool()
    const res = await pool.query<LastMessageRow>(
      `
      SELECT text, message_date AS "messageDate"
      FROM messages
      WHERE chat_id = $1::bigint
        AND user_id = $2::bigint
      ORDER BY message_date DESC, message_id DESC
      LIMIT $3::int;
      `,
      [params.chatId, params.userId, params.limit]
    )

    return res.rows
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
