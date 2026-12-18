CREATE TABLE return_feedback (
 session_id INTEGER PRIMARY KEY REFERENCES focus_sessions(id),
 user_id INTEGER NOT NULL REFERENCES users(id),
 gap_days INTEGER NOT NULL CHECK(gap_days >= 3),
 created_at INTEGER NOT NULL,
 acknowledged_at INTEGER
);
CREATE INDEX pending_feedback ON return_feedback(user_id, acknowledged_at, session_id);
CREATE INDEX completed_user_time ON focus_sessions(user_id, ended_at DESC, id DESC) WHERE status='COMPLETED';
PRAGMA user_version=2;
