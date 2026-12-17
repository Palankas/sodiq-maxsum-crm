CREATE TABLE IF NOT EXISTS sm_settings (
  name TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sm_bot_updates (
  bot_id TEXT NOT NULL,
  update_id INTEGER NOT NULL,
  PRIMARY KEY(bot_id, update_id)
);
