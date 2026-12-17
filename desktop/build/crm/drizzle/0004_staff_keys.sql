ALTER TABLE staff_users ADD COLUMN staff_key TEXT;
--> statement-breakpoint
UPDATE staff_users SET staff_key=username WHERE staff_key IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS staff_key_unique ON staff_users(staff_key);
