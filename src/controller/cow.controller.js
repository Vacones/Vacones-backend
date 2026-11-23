import { z } from 'zod';
import { pool } from '../db.js';
import { HttpError, optionalText, parse, text, uuid } from '../http.js';
import { CowModel } from '../model/cow.model.js';
import { cowParam, date, idParam, notFound, nullableText, object } from './common.js';

const cows = new CowModel(pool);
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
