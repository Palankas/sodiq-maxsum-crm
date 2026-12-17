CREATE TABLE IF NOT EXISTS staff_users (username TEXT PRIMARY KEY, role TEXT NOT NULL CHECK(role IN ('admin','registrar','doctor')), salt TEXT NOT NULL, password_hash TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS staff_sessions (token_hash TEXT PRIMARY KEY, username TEXT NOT NULL, platform_id TEXT NOT NULL, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS staff_attempts (platform_id TEXT PRIMARY KEY, count INTEGER NOT NULL, until_ms INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS clinic_state_head (id INTEGER PRIMARY KEY CHECK(id=1), version TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS clinic_state_chunks (version TEXT NOT NULL, part INTEGER NOT NULL, content TEXT NOT NULL, PRIMARY KEY(version,part));
