CREATE TABLE break_sessions (
 id INTEGER PRIMARY KEY,
 user_id INTEGER NOT NULL REFERENCES users(id),
 source_session_id INTEGER NOT NULL UNIQUE,
 status TEXT NOT NULL CHECK(status IN ('RUNNING','DISMISSED','CONTINUED')),
 started_at INTEGER NOT NULL,
 duration_seconds INTEGER NOT NULL CHECK(duration_seconds BETWEEN 60 AND 3600 AND duration_seconds%60=0),
 next_session_id INTEGER UNIQUE,
 FOREIGN KEY(source_session_id,user_id) REFERENCES focus_sessions(id,user_id),
 FOREIGN KEY(next_session_id,user_id) REFERENCES focus_sessions(id,user_id),
 CHECK((status='CONTINUED' AND next_session_id IS NOT NULL) OR (status<>'CONTINUED' AND next_session_id IS NULL))
);
CREATE UNIQUE INDEX one_pending_break ON break_sessions(user_id) WHERE status='RUNNING';
PRAGMA user_version=5;
