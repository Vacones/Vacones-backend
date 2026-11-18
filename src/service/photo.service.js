import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config.js';
import { HttpError } from '../http.js';

export async function savePhotos(analysisId, files) {
  if (!files || files.length !== 3) throw new HttpError(400, 'Sube exactamente tres fotos JPEG en el campo photos');
  for (const file of files) {
    if (file.mimetype !== 'image/jpeg' || file.buffer[0] !== 0xff || file.buffer[1] !== 0xd8 || file.buffer[2] !== 0xff) {
      throw new HttpError(400, 'Solo se aceptan fotos JPEG');
    }
  }
  const keys = [1, 2, 3].map(n => `analyses/${analysisId}/${n}.jpg`);
  const dir = path.join(config.photoDir, 'analyses', analysisId);
  await mkdir(dir, { recursive: true });
  for (let i = 0; i < 3; i++) await writeFile(path.join(dir, `${i + 1}.jpg`), files[i].buffer, { flag: 'wx' });
  return keys;
}
