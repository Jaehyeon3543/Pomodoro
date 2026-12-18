import Database from 'better-sqlite3';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
export function openDatabase(filename = ':memory:') {
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true });
  const db = new Database(filename);
  db.pragma('foreign_keys = ON');
  db.pragma('journal_mode = WAL');
  db.pragma('busy_timeout = 5000');
  const version = db.pragma('user_version', { simple: true });
  if (version > 2) throw new Error('Unsupported database version');
  if (version === 0) db.transaction(() => db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))).immediate();
  if (version < 2) db.transaction(() => db.exec(readFileSync(new URL('./002-return-feedback.sql', import.meta.url), 'utf8'))).immediate();
  return db;
}
