CREATE TABLE IF NOT EXISTS chats (
  chat_id BIGINT PRIMARY KEY,
  type TEXT NOT NULL,
  title TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  user_id BIGINT PRIMARY KEY,
  is_bot BOOLEAN NOT NULL,
  username TEXT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS messages (
  chat_id BIGINT NOT NULL REFERENCES chats(chat_id) ON DELETE CASCADE,
  message_id BIGINT NOT NULL,
  user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  message_date TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (chat_id, message_id)
);

CREATE TABLE IF NOT EXISTS chat_users (
  chat_id BIGINT NOT NULL REFERENCES chats(chat_id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  first_seen_at TIMESTAMPTZ NOT NULL,
  last_seen_at TIMESTAMPTZ NOT NULL,
  message_count BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (chat_id, user_id)
);

CREATE INDEX IF NOT EXISTS messages_chat_date_idx
  ON messages(chat_id, message_date)
  INCLUDE (user_id);

CREATE INDEX IF NOT EXISTS messages_chat_user_recent_idx
  ON messages(chat_id, user_id, message_date DESC, message_id DESC);

CREATE INDEX IF NOT EXISTS chat_users_chat_count_idx
  ON chat_users(chat_id, message_count DESC);
