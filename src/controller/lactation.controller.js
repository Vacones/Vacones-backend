import { pool } from '../db.js';
import { parse, uuid } from '../http.js';
import { CowModel } from '../model/cow.model.js';
import { LactationModel } from '../model/lactation.model.js';
import { cowParam, date, idParam, notFound, object } from './common.js';

const cows = new CowModel(pool), lactations = new LactationModel(pool);
export async function list(req, res) { res.json(await lactations.list(idParam(req), cowParam(req))); }
export async function create(req, res) {
  const body = parse(object({ calving_date: date }), req.body);
  notFound(await cows.get(idParam(req), cowParam(req)));
  res.status(201).json(await lactations.create(idParam(req), cowParam(req), body.calving_date));
}
export async function end(req, res) {
  const body = parse(object({ ended_on: date }), req.body);
  res.json(notFound(await lactations.end(idParam(req), cowParam(req), parse(uuid, req.params.lactationId), body.ended_on)));
}
