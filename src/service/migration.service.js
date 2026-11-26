import { readFile } from 'node:fs/promises';
import { pool } from '../db.js';

/** Additive schema change required by the invitation API, safe to rerun on each boot. */
export async function ensureInvitationSchema() {
  const sql = await readFile(new URL('../../migrations/004_ranch_invitations.sql', import.meta.url), 'utf8');
  await pool.query(sql);
}
