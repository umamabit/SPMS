// Starts a bundled PostgreSQL server for local development (no system install needed).
// Data lives in backend/.pgdata. Stop with Ctrl+C.
const path = require('path');
const fs = require('fs');
const EmbeddedPostgres = require('embedded-postgres').default;

const dataDir = path.join(__dirname, '..', '.pgdata');
const pg = new EmbeddedPostgres({ databaseDir: dataDir, user: 'postgres', password: 'postgres', port: 5433, persistent: true });

(async () => {
  const fresh = !fs.existsSync(path.join(dataDir, 'PG_VERSION'));
  if (fresh) await pg.initialise();
  await pg.start();
  for (const db of ['spms', 'spms_test']) {
    try { await pg.createDatabase(db); console.log(`Created database ${db}`); } catch { /* already exists */ }
  }
  console.log('PostgreSQL running on postgresql://postgres:postgres@localhost:5433 (Ctrl+C to stop)');
  const stop = async () => { await pg.stop(); process.exit(0); };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
})().catch((e) => { console.error(e); process.exit(1); });
