CREATE TABLE IF NOT EXISTS users (
 id INTEGER PRIMARY KEY,
 username TEXT NOT NULL COLLATE NOCASE UNIQUE CHECK(length(username) BETWEEN 4 AND 20),
 password_hash TEXT NOT NULL,
 created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS goals (
 id INTEGER PRIMARY KEY,
 user_id INTEGER NOT NULL REFERENCES users(id),
 title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 100),
 status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE','ARCHIVED')),
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 UNIQUE(id,user_id)
);
CREATE TABLE IF NOT EXISTS focus_sessions (
 id INTEGER PRIMARY KEY,
 user_id INTEGER NOT NULL REFERENCES users(id),
 goal_id INTEGER NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('IN_PROGRESS','COMPLETED','CANCELLED','EXPIRED')),
 started_at INTEGER NOT NULL,
 ended_at INTEGER,
 FOREIGN KEY(goal_id,user_id) REFERENCES goals(id,user_id),
 CHECK((status='IN_PROGRESS' AND ended_at IS NULL) OR
       (status<>'IN_PROGRESS' AND ended_at IS NOT NULL AND ended_at>=started_at)),
 CHECK(status<>'COMPLETED' OR (ended_at>=started_at+1500000 AND ended_at<started_at+3300000)),
 CHECK(status<>'EXPIRED' OR ended_at=started_at+3300000)
);
CREATE UNIQUE INDEX IF NOT EXISTS one_running_per_user ON focus_sessions(user_id) WHERE status='IN_PROGRESS';
CREATE INDEX IF NOT EXISTS goal_history ON focus_sessions(goal_id,ended_at DESC,id DESC);
CREATE INDEX IF NOT EXISTS user_history ON focus_sessions(user_id,id DESC);
CREATE TABLE IF NOT EXISTS notes (
 id INTEGER PRIMARY KEY,
 session_id INTEGER NOT NULL UNIQUE REFERENCES focus_sessions(id),
 content TEXT NOT NULL CHECK(length(content) BETWEEN 1 AND 200),
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS auth_sessions (
 sid TEXT PRIMARY KEY, data TEXT NOT NULL, last_seen INTEGER NOT NULL, absolute_expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS revoked_sessions (sid TEXT PRIMARY KEY, expires_at INTEGER NOT NULL);
PRAGMA user_version=1;
