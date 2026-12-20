CREATE TABLE staff_users_431 (
 username TEXT PRIMARY KEY,
 role TEXT NOT NULL CHECK(role IN ('admin','registrar','doctor','technician')),
 salt TEXT NOT NULL, password_hash TEXT NOT NULL, staff_key TEXT
);
--> statement-breakpoint
INSERT INTO staff_users_431(username,role,salt,password_hash,staff_key)
SELECT username,role,salt,password_hash,COALESCE(staff_key,username) FROM staff_users;
--> statement-breakpoint
DROP TABLE staff_users;
--> statement-breakpoint
ALTER TABLE staff_users_431 RENAME TO staff_users;
--> statement-breakpoint
CREATE UNIQUE INDEX staff_key_unique ON staff_users(staff_key);
