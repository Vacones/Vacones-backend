import { readFile, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';

const source = await readFile('.env.example', 'utf8');
const secret = randomBytes(48).toString('hex');
try {
  await writeFile('.env', source.replace('REEMPLAZAR_CON_UN_SECRETO_ALEATORIO_DE_32_BYTES_O_MAS', secret), {
    flag: 'wx', mode: 0o600
  });
  console.log('Se creó .env con un JWT_SECRET aleatorio. No subas .env a GitHub.');
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  console.log('.env ya existe; no se modificó.');
}
