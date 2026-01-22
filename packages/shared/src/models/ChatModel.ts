import { getPool } from '../db/pool.js'

export type ChatUpsert = {
  chatId: string
  type: string
  title?: string | null
}

export class ChatModel {
  static async upsert(chat: ChatUpsert): Promise<void> {
    const pool = getPool()
    await pool.query(
      `
      INSERT INTO chats (chat_id, type, title)
      VALUES ($1::bigint, $2::text, $3::text)
      ON CONFLICT (chat_id)
      DO UPDATE SET
        type = EXCLUDED.type,
        title = EXCLUDED.title,
        updated_at = now();
      `,
      [chat.chatId, chat.type, chat.title ?? null]
    )
  }
}
