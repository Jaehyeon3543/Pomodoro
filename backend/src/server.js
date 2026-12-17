import { createServer } from 'node:http';
import { once } from 'node:events';
import { loadConfig } from './config.js';
import { openDatabase } from './db/index.js';
import { createApp } from './app.js';

let db;
let sessionCleanup;
try {
  const config = loadConfig();
  db = openDatabase(config.dbPath);
  const { app, store } = await createApp({ config, db, onError: ({ code }) => console.error(code) });
  store.pruneExpired();
  sessionCleanup = setInterval(() => {
    try { store.pruneExpired(); }
    catch { console.error('SESSION_CLEANUP_FAILED'); }
  }, 60 * 60 * 1000);
  sessionCleanup.unref();
  const server = createServer(app);
  server.requestTimeout = 30000;
  server.headersTimeout = 15000;
  server.listen(config.port, config.host);
  await once(server, 'listening');
  console.log(`Pomodoro API listening on ${config.host}:${config.port} (${config.mode})`);

  let stopping = false;
  function shutdown() {
    if (stopping) return;
    stopping = true;
    clearInterval(sessionCleanup);
    server.close(error => {
      db.close();
      process.exitCode = error ? 1 : 0;
    });
    setTimeout(() => { server.closeAllConnections(); }, 10000).unref();
  }
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
} catch (error) {
  clearInterval(sessionCleanup);
  if (db?.open) db.close();
  // Configuration errors are safe; never print DB errors, request bodies or secrets.
  console.error('Server startup failed. Check environment, port availability and database permissions.');
  process.exitCode = 1;
}
