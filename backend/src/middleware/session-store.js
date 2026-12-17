import session from 'express-session';

export const DAY = 86400000;
export const IDLE_TTL = 7 * DAY;
export const ABSOLUTE_TTL = 14 * DAY;

// Only authentication/session metadata is written by this store, never study data.
export class SQLiteStore extends session.Store {
  constructor(db, now = Date.now) {
    super();
    this.db = db;
    this.now = now;
  }

  isExpired(row, time) {
    return time >= row.absolute_expires || time >= row.last_seen + IDLE_TTL;
  }

  get(sid, callback) {
    let data;
    try {
      const row = this.db.prepare('SELECT * FROM auth_sessions WHERE sid=?').get(sid);
      if (row && !this.isExpired(row, this.now())) data = JSON.parse(row.data);
      else if (row) this.revoke(sid, this.now());
    } catch (error) { return callback(error); }
    callback(null, data ?? null);
  }

  set(sid, data, callback = () => {}) {
    try {
      this.db.transaction(() => {
        const time = this.now();
        if (this.db.prepare('SELECT 1 FROM revoked_sessions WHERE sid=?').get(sid)) return;
        const row = this.db.prepare('SELECT * FROM auth_sessions WHERE sid=?').get(sid);
        // A delayed response must not revive a session that expired meanwhile.
        if (row && this.isExpired(row, time)) { this.revoke(sid, time); return; }
        const loginAt = Number.isFinite(data.loginAt) ? data.loginAt : null;
        const absolute = loginAt === null ? time + IDLE_TTL : loginAt + ABSOLUTE_TTL;
        if (absolute <= time) { this.revoke(sid, time); return; }
        this.db.prepare(`INSERT INTO auth_sessions VALUES (?,?,?,?)
          ON CONFLICT(sid) DO UPDATE SET data=excluded.data,
          last_seen=MAX(auth_sessions.last_seen,excluded.last_seen),
          absolute_expires=MIN(auth_sessions.absolute_expires,excluded.absolute_expires)`)
          .run(sid, JSON.stringify(data), time, absolute);
      }).immediate();
    } catch (error) { return callback(error); }
    callback();
  }

  touch(sid, data, callback = () => {}) {
    try {
      this.db.transaction(() => {
        const time = this.now();
        const row = this.db.prepare('SELECT * FROM auth_sessions WHERE sid=?').get(sid);
        if (!row) return;
        if (this.isExpired(row, time)) { this.revoke(sid, time); return; }
        this.db.prepare('UPDATE auth_sessions SET last_seen=MAX(last_seen,?) WHERE sid=?').run(time, sid);
      }).immediate();
    } catch (error) { return callback(error); }
    callback();
  }

  pruneExpired() {
    return this.db.transaction(() => {
      const time = this.now();
      this.db.prepare('DELETE FROM revoked_sessions WHERE expires_at<=?').run(time);
      // Preserve revocation protection against in-flight set/touch calls after cleanup.
      this.db.prepare(`INSERT INTO revoked_sessions(sid,expires_at)
        SELECT sid, ? FROM auth_sessions WHERE absolute_expires<=? OR last_seen<=?
        ON CONFLICT(sid) DO UPDATE SET expires_at=MAX(revoked_sessions.expires_at,excluded.expires_at)`)
        .run(time + ABSOLUTE_TTL, time, time - IDLE_TTL);
      return this.db.prepare('DELETE FROM auth_sessions WHERE absolute_expires<=? OR last_seen<=?')
        .run(time, time - IDLE_TTL).changes;
    }).immediate();
  }

  revoke(sid, time) {
    this.db.transaction(() => {
      this.db.prepare('DELETE FROM auth_sessions WHERE sid=?').run(sid);
      this.db.prepare('INSERT OR REPLACE INTO revoked_sessions VALUES (?,?)').run(sid, time + ABSOLUTE_TTL);
      this.db.prepare('DELETE FROM revoked_sessions WHERE expires_at<?').run(time);
    }).immediate();
  }

  destroy(sid, callback = () => {}) {
    try { this.revoke(sid, this.now()); }
    catch (error) { return callback(error); }
    callback();
  }
}
