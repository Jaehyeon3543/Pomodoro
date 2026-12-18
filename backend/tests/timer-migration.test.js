import test from 'node:test';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDatabase } from '../src/db/index.js';
import { SCHEMA_VERSION } from '../src/db/migrate.js';
test('v2 upgrade preserves IDs, notes, feedback, in-progress, expired and authentication rows',()=>{
  const dir=mkdtempSync(join(tmpdir(),'pomodoro-timer-migration-')),filename=join(dir,'old.sqlite');
  try {
    const old=new Database(filename);old.exec(readFileSync(new URL('../src/db/schema.sql',import.meta.url),'utf8'));old.exec(readFileSync(new URL('../src/db/002-return-feedback.sql',import.meta.url),'utf8'));
    old.exec(`INSERT INTO users VALUES (1,'old_user','hash',0);
      INSERT INTO goals VALUES (1,1,'old goal','ACTIVE',0,0);
      INSERT INTO focus_sessions VALUES (10,1,1,'COMPLETED',0,1500000);
      INSERT INTO focus_sessions VALUES (11,1,1,'EXPIRED',0,3300000);
      INSERT INTO focus_sessions VALUES (12,1,1,'IN_PROGRESS',0,NULL);
      INSERT INTO notes VALUES (1,10,'keep note',0,0);
      INSERT INTO return_feedback VALUES (10,1,3,1500000,NULL);
      INSERT INTO auth_sessions VALUES ('keep-auth','{}',0,999);`);old.close();
    const db=openDatabase(filename);
    try {
      assert.equal(db.pragma('user_version',{simple:true}),SCHEMA_VERSION);
      assert.equal(db.pragma('foreign_keys',{simple:true}),1);
      assert.deepEqual(db.pragma('foreign_key_check'),[]);
      assert.deepEqual(db.prepare('SELECT id,focus_duration_seconds FROM focus_sessions ORDER BY id').all(),[{id:10,focus_duration_seconds:1500},{id:11,focus_duration_seconds:1500},{id:12,focus_duration_seconds:1500}]);
      assert.equal(db.prepare('SELECT content FROM notes').get().content,'keep note');
      assert.equal(db.prepare('SELECT session_id FROM return_feedback').get().session_id,10);
      assert.equal(db.prepare('SELECT sid FROM auth_sessions').get().sid,'keep-auth');
      assert.throws(()=>db.prepare("INSERT INTO focus_sessions(user_id,goal_id,status,started_at) VALUES (1,1,'IN_PROGRESS',1)").run());
      assert.throws(()=>db.prepare("UPDATE focus_sessions SET focus_duration_seconds=60 WHERE id=10").run());
    } finally {db.close();}
    const reopened=openDatabase(filename);reopened.close();
  } finally {rmSync(dir,{recursive:true,force:true});}
});
