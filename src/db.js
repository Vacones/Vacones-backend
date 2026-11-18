import pg from 'pg';
import { config } from './config.js';

// BCS usa NUMERIC(3,2); devolver números JSON facilita gráficas y comparaciones.
pg.types.setTypeParser(1700, value => Number(value));
export const pool = new pg.Pool({ connectionString: config.databaseUrl, max: 10, connectionTimeoutMillis: 5000 });

export async function transaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
