import { getPool } from '../db/pool.js'

export type UserUpsert = {
  userId: string
  isBot: boolean
  username?: string | null
  firstName: string
  lastName?: string | null
}

export class UserModel {
  static async upsert(user: UserUpsert): Promise<void> {
    const pool = getPool()
    await pool.query(
      `
      INSERT INTO users (user_id, is_bot, username, first_name, last_name)
      VALUES ($1::bigint, $2::boolean, $3::text, $4::text, $5::text)
      ON CONFLICT (user_id)
      DO UPDATE SET
        is_bot = EXCLUDED.is_bot,
        username = EXCLUDED.username,
        first_name = EXCLUDED.first_name,
        last_name = EXCLUDED.last_name,
        updated_at = now();
      `,
      [user.userId, user.isBot, user.username ?? null, user.firstName, user.lastName ?? null]
    )
  }
}
