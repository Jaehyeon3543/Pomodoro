CREATE TABLE focus_sessions_new (
 id INTEGER PRIMARY KEY,
 user_id INTEGER NOT NULL REFERENCES users(id),
 goal_id INTEGER NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('IN_PROGRESS','COMPLETED','CANCELLED','EXPIRED')),
 started_at INTEGER NOT NULL,
 ended_at INTEGER,
 focus_duration_seconds INTEGER NOT NULL DEFAULT 1500 CHECK(focus_duration_seconds BETWEEN 60 AND 10800 AND focus_duration_seconds%60=0),
 FOREIGN KEY(goal_id,user_id) REFERENCES goals(id,user_id),
 UNIQUE(id,user_id),
 CHECK((status='IN_PROGRESS' AND ended_at IS NULL) OR
       (status<>'IN_PROGRESS' AND ended_at IS NOT NULL AND ended_at>=started_at)),
 CHECK(status<>'COMPLETED' OR (ended_at>=started_at+focus_duration_seconds*1000 AND ended_at<started_at+(focus_duration_seconds+1800)*1000)),
 CHECK(status<>'EXPIRED' OR ended_at=started_at+(focus_duration_seconds+1800)*1000)
);
INSERT INTO focus_sessions_new(id,user_id,goal_id,status,started_at,ended_at)
 SELECT id,user_id,goal_id,status,started_at,ended_at FROM focus_sessions;
DROP TABLE focus_sessions;
ALTER TABLE focus_sessions_new RENAME TO focus_sessions;
CREATE UNIQUE INDEX one_running_per_user ON focus_sessions(user_id) WHERE status='IN_PROGRESS';
CREATE INDEX goal_history ON focus_sessions(goal_id,ended_at DESC,id DESC);
CREATE INDEX user_history ON focus_sessions(user_id,id DESC);
CREATE INDEX completed_user_time ON focus_sessions(user_id,ended_at DESC,id DESC) WHERE status='COMPLETED';
CREATE TRIGGER immutable_focus_duration BEFORE UPDATE OF focus_duration_seconds ON focus_sessions
 WHEN NEW.focus_duration_seconds<>OLD.focus_duration_seconds
 BEGIN SELECT RAISE(ABORT,'Focus duration is immutable'); END;
PRAGMA user_version=4;
