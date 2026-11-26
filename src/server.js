import { app } from './app.js';
import { config } from './config.js';
import { pool } from './db.js';
import { ensureInvitationSchema } from './service/migration.service.js';

await ensureInvitationSchema();

const server = app.listen(config.port, config.host, () => {
  console.log(`Vacones backend local en http://${config.host}:${config.port}`);
});

async function shutdown() {
  server.close();
  await pool.end();
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
