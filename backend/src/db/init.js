import { openDatabase } from './index.js';
import { databasePath } from '../config.js';

const db = openDatabase(databasePath());
try {
  console.log(`Database initialized. Schema version: ${db.pragma('user_version', { simple: true })}`);
} finally { db.close(); }
