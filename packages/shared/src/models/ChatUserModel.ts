import { getPool } from '../db/pool.js'

export type ChatUserUpsert = {
  chatId: string
  userId: string
  seenAt: Date
  incrementBy?: number
}

export class ChatUserModel {
  static async upsertAndIncrement(params: ChatUserUpsert): Promise<void> {
    const pool = getPool()
    const inc = params.incrementBy ?? 1

    await pool.query(
      `
      INSERT INTO chat_users (chat_id, user_id, first_seen_at, last_seen_at, message_count)
      VALUES ($1::bigint, $2::bigint, $3::timestamptz, $3::timestamptz, $4::bigint)
      ON CONFLICT (chat_id, user_id)
      DO UPDATE SET
        last_seen_at = EXCLUDED.last_seen_at,
        message_count = chat_users.message_count + EXCLUDED.message_count;
      `,
      [params.chatId, params.userId, params.seenAt, inc]
    )
  }

  static async deleteForUser(params: { chatId: string; userId: string }): Promise<void> {
    const pool = getPool()
    await pool.query('DELETE FROM chat_users WHERE chat_id = $1::bigint AND user_id = $2::bigint', [
      params.chatId,
      params.userId
    ])
  }
}
