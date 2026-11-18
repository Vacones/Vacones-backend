import { pool } from '../db.js';
import { HttpError, parse, text } from '../http.js';
import { RanchModel } from '../model/ranch.model.js';
import { createRanchWithOwner } from '../service/ranch.service.js';
import { idParam, notFound, object } from './common.js';

const ranches = new RanchModel(pool);
export async function list(req, res) { res.json(await ranches.listForUser(req.userId)); }
export async function create(req, res) {
  const body = parse(object({ name: text(120), timezone: text(80).default('America/Mexico_City') }), req.body);
  res.status(201).json(await createRanchWithOwner(req.userId, body.name, body.timezone));
}
export async function update(req, res) {
  const body = parse(object({ name: text(120).optional(), timezone: text(80).optional() }), req.body);
  if (!Object.keys(body).length) throw new HttpError(400, 'No hay cambios');
  res.json(notFound(await ranches.update(idParam(req), body.name, body.timezone)));
}
