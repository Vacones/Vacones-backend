import { pool } from '../db.js';
import { parse, text, uuid } from '../http.js';
import { CorralModel } from '../model/corral.model.js';
import { idParam, notFound, object } from './common.js';

const corrals = new CorralModel(pool);
export async function list(req, res) { res.json(await corrals.list(idParam(req))); }
export async function create(req, res) {
  const body = parse(object({ name: text(120) }), req.body);
  res.status(201).json(await corrals.create(idParam(req), body.name));
}
export async function update(req, res) {
  const body = parse(object({ name: text(120) }), req.body);
  res.json(notFound(await corrals.update(idParam(req), parse(uuid, req.params.corralId), body.name)));
}
