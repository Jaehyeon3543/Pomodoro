import session from 'express-session';
export const DAY = 86400000;
export class SQLiteStore extends session.Store {
  constructor(db, now) { super(); this.db = db; this.now = now; }
  get(sid, callback) {
    try {
      const row = this.db.prepare('SELECT * FROM auth_sessions WHERE sid=?').get(sid);
      if (!row) return callback(null,null);
      if (this.now() >= row.absolute_expires || this.now() >= row.last_seen + 7*DAY) return this.destroy(sid, e => callback(e,null));
      callback(null,JSON.parse(row.data));
    } catch(e) { callback(e); }
  }
  set(sid, data, callback = () => {}) {
    try {
      const now = this.now();
      this.db.transaction(() => {
        if (this.db.prepare('SELECT 1 FROM revoked_sessions WHERE sid=?').get(sid)) return;
        const absolute = data.loginAt ? data.loginAt + 14*DAY : now + 7*DAY;
        this.db.prepare(`INSERT INTO auth_sessions VALUES (?,?,?,?) ON CONFLICT(sid) DO UPDATE SET
          data=excluded.data, last_seen=MAX(auth_sessions.last_seen,excluded.last_seen),
          absolute_expires=MIN(auth_sessions.absolute_expires,excluded.absolute_expires)`)
          .run(sid,JSON.stringify(data),now,absolute);
      }).immediate();
      callback();
    } catch(e) { callback(e); }
  }
  touch(sid, data, callback = () => {}) {
    try { this.db.prepare('UPDATE auth_sessions SET last_seen=MAX(last_seen,?) WHERE sid=?').run(this.now(),sid); callback(); }
    catch(e) { callback(e); }
  }
  destroy(sid, callback = () => {}) {
    try {
      this.db.transaction(() => {
        this.db.prepare('DELETE FROM auth_sessions WHERE sid=?').run(sid);
        this.db.prepare('INSERT OR REPLACE INTO revoked_sessions VALUES (?,?)').run(sid,this.now()+14*DAY);
        this.db.prepare('DELETE FROM revoked_sessions WHERE expires_at<?').run(this.now());
      }).immediate();
      callback();
    } catch(e) { callback(e); }
  }
}
