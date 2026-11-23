import { createReadStream } from 'node:fs';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { config } from '../config.js';
import { HttpError } from '../http.js';

const s3 = config.photoSource === 's3'
  ? new S3Client({ region: config.s3Region, endpoint: config.s3Endpoint })
  : null;

export async function savePhotos(analysisId, files) {
  if (!files || files.length !== 3) throw new HttpError(400, 'Sube exactamente tres fotos JPEG en el campo photos');
  for (const file of files) {
    if (file.mimetype !== 'image/jpeg' || file.buffer[0] !== 0xff || file.buffer[1] !== 0xd8 || file.buffer[2] !== 0xff) {
      throw new HttpError(400, 'Solo se aceptan fotos JPEG');
    }
  }
  const keys = [1, 2, 3].map(n => `analyses/${analysisId}/${n}.jpg`);
  if (s3) {
    const uploaded = [];
    try {
      for (let i = 0; i < 3; i++) {
        await s3.send(new PutObjectCommand({
          Bucket: config.photoBucket,
          Key: keys[i],
          Body: files[i].buffer,
          ContentType: 'image/jpeg'
        }));
        uploaded.push(keys[i]);
      }
    } catch (error) {
      await Promise.allSettled(uploaded.map(Key =>
        s3.send(new DeleteObjectCommand({ Bucket: config.photoBucket, Key }))));
      throw error;
    }
    return keys;
  }
  const dir = path.join(config.photoDir, 'analyses', analysisId);
  await mkdir(dir, { recursive: true });
  for (let i = 0; i < 3; i++) await writeFile(path.join(dir, `${i + 1}.jpg`), files[i].buffer, { flag: 'wx' });
  return keys;
}

export async function openPhoto(key) {
  if (!/^analyses\/[0-9a-f-]{36}\/[1-3]\.jpg$/i.test(key)) {
    throw new HttpError(404, 'Foto no encontrada');
  }
  if (s3) {
    try {
      const object = await s3.send(new GetObjectCommand({ Bucket: config.photoBucket, Key: key }));
      if (!object.Body) throw new HttpError(404, 'Foto no encontrada');
      return { stream: object.Body, length: object.ContentLength };
    } catch (error) {
      if (error.name === 'NoSuchKey' || error.name === 'NotFound') {
        throw new HttpError(404, 'Foto no encontrada');
      }
      throw error;
    }
  }
  const file = path.resolve(config.photoDir, key);
  const base = path.resolve(config.photoDir);
  if (!file.startsWith(base + path.sep)) throw new HttpError(404, 'Foto no encontrada');
  try {
    const details = await stat(file);
    if (!details.isFile()) throw new HttpError(404, 'Foto no encontrada');
    return { stream: createReadStream(file), length: details.size };
  } catch (error) {
    if (error.code === 'ENOENT') throw new HttpError(404, 'Foto no encontrada');
    throw error;
  }
}
