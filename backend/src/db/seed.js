import { openDatabase } from './index.js';
import { databasePath } from '../config.js';
import { HASH_OPTIONS } from '../services/auth.js';
import argon2 from 'argon2';

// CLI-only fixture generation; no timer shortcuts or sample credentials in the API.
const username = process.env.DEMO_USERNAME;
const password = process.env.DEMO_PASSWORD;
if (!username || !password) {
  console.error('Set DEMO_USERNAME and DEMO_PASSWORD for a new demo account.');
  process.exitCode = 1;
} else {
  const db = openDatabase(databasePath());
  try {
    if (!/^[a-zA-Z0-9_]{4,20}$/.test(username) || !password.isWellFormed() || [...password].length < 15 || [...password].length > 128) throw new Error('Invalid demo credentials');
    if (db.prepare('SELECT 1 FROM users WHERE username=?').get(username)) throw new Error('Account already exists; no data was changed');
    const time = Date.now(), hash = await argon2.hash(password, HASH_OPTIONS);
    db.transaction(() => {
      const uid = db.prepare('INSERT INTO users(username,password_hash,created_at) VALUES (?,?,?)').run(username, hash, time).lastInsertRowid;
      const insertGoal = db.prepare('INSERT INTO goals(user_id,title,status,created_at,updated_at) VALUES (?,?,?,?,?)');
      const ids = [['자료구조', 'ACTIVE'], ['영어 회화', 'ACTIVE'], ['UX 디자인 개론', 'ACTIVE'], ['알고리즘 기초', 'ARCHIVED']].map(([title, status]) => Number(insertGoal.run(uid, title, status, time, time).lastInsertRowid));
      for (let i = 0; i < 12; i++) {
        const end = time - (12 - i) * 86400000;
        const s = db.prepare("INSERT INTO focus_sessions(user_id,goal_id,status,started_at,ended_at) VALUES (?,?,'COMPLETED',?,?)").run(uid, ids[i % 4], end - 1500000, end).lastInsertRowid;
        if (i % 4 === 0) db.prepare('INSERT INTO notes(session_id,content,created_at,updated_at) VALUES (?,?,?,?)').run(s, '다음에는 이진 탐색 트리 삭제 연산 구현하기', end, end);
      }
      if (process.env.DEMO_READY_SESSION === '1') {
        db.prepare("INSERT INTO focus_sessions(user_id,goal_id,status,started_at) VALUES (?,?,'IN_PROGRESS',?)").run(uid, ids[0], time - 1500000);
      }
    }).immediate();
    console.log('Demo account and 12 completed sessions created. Credentials were not printed.');
  } catch (error) {
    console.error(error.message === 'Account already exists; no data was changed' ? error.message : 'Demo seed failed. Check credentials and database permissions.');
    process.exitCode = 1;
  } finally { db.close(); }
}
