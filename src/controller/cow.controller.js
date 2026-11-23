import { z } from 'zod';
import { pipeline } from 'node:stream/promises';
import { pool } from '../db.js';
import { HttpError, optionalText, parse, text, uuid } from '../http.js';
import { CowModel } from '../model/cow.model.js';
import { AnalysisModel } from '../model/analysis.model.js';
import { openPhoto } from '../service/photo.service.js';
import { cowParam, date, idParam, notFound, nullableText, object } from './common.js';

const cows = new CowModel(pool);
const analyses = new AnalysisModel(pool);
const fields = { name: nullableText(120), ear_tag: text(100), breed: nullableText(120),
  corral_id: uuid.nullable().optional(), notes: optionalText(2000),
  birth_date: date.nullable().optional(), weight_kg: z.number().positive().nullable().optional(),
  weight_measured_on: date.nullable().optional() };

async function validateDates(ranchId, body) {
  const dates = [body.birth_date, body.weight_measured_on].filter(Boolean);
  if (!dates.length) return;
  const today = await cows.localDate(ranchId);
  if (!today) throw new HttpError(400, 'Verifica la zona horaria del rancho');
  if (dates.some(value => value > today)) throw new HttpError(400, 'La fecha no puede ser futura');
}

export async function list(req, res) {
  const query = parse(object({ status: z.enum(['active', 'archived']).optional() }), req.query);
  res.json(await cows.list(idParam(req), query.status));
}
export async function get(req, res) { res.json(notFound(await cows.get(idParam(req), cowParam(req)))); }
export async function photo(req, res) {
  const ranchId = idParam(req), cowId = cowParam(req);
  notFound(await cows.get(ranchId, cowId));
  const analysis = notFound(await analyses.latestPhotoForCow(ranchId, cowId));
  const image = await openPhoto(analysis.image_s3_key);
  res.set({ 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=60',
    'X-Content-Type-Options': 'nosniff' });
  if (image.length != null) res.set('Content-Length', String(image.length));
  try {
    await pipeline(image.stream, res);
  } catch (error) {
    if (res.headersSent) res.destroy(error);
    else throw error;
  }
}
export async function create(req, res) {
  const body = parse(object(fields), req.body);
  const ranchId = idParam(req);
  await validateDates(ranchId, body);
  res.status(201).json(await cows.create(ranchId, body));
}
export async function update(req, res) {
  const body = parse(object({ ...fields, ear_tag: text(100).optional(), status: z.enum(['active', 'archived']).optional() }), req.body);
  if (!Object.keys(body).length) throw new HttpError(400, 'No hay cambios');
  const ranchId = idParam(req);
  await validateDates(ranchId, body);
  res.json(notFound(await cows.update(ranchId, cowParam(req), body)));
}
