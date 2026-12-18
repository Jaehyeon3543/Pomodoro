CREATE TABLE user_preferences (
 user_id INTEGER PRIMARY KEY REFERENCES users(id),
 focus_minutes INTEGER NOT NULL DEFAULT 25 CHECK(focus_minutes BETWEEN 1 AND 180),
 break_minutes INTEGER NOT NULL DEFAULT 5 CHECK(break_minutes BETWEEN 1 AND 60),
 alarm_enabled INTEGER NOT NULL DEFAULT 1 CHECK(alarm_enabled IN (0,1)),
 alarm_volume INTEGER NOT NULL DEFAULT 60 CHECK(alarm_volume BETWEEN 0 AND 100),
 updated_at INTEGER NOT NULL
);
PRAGMA user_version=3;
