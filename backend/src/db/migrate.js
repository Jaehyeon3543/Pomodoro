import { readFileSync } from 'node:fs';
const scripts = ['schema.sql', '002-return-feedback.sql', '003-preferences.sql', '004-variable-focus.sql', '005-breaks.sql'];
export const SCHEMA_VERSION = scripts.length;
export function migrate(db) {
  // SQLite table-rebuild protocol: FK enforcement toggles outside the transaction.
  db.pragma('foreign_keys = OFF');
  try {
    db.transaction(() => {
      const version = db.pragma('user_version', { simple: true });
      if (version > SCHEMA_VERSION) throw new Error('Unsupported database version');
      for (let index = version; index < scripts.length; index++) {
        db.exec(readFileSync(new URL(scripts[index], import.meta.url), 'utf8'));
      }
      if (db.pragma('foreign_key_check').length) throw new Error('Migration foreign key validation failed');
    }).immediate();
  } finally { db.pragma('foreign_keys = ON'); }
}
