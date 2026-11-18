import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { pool } from '../db.js';
import { HttpError, parse, uuid } from '../http.js';
import { AnalysisModel } from '../model/analysis.model.js';
import { CowModel } from '../model/cow.model.js';
import { analysisParam, cowParam, idParam, notFound, object } from './common.js';

const analyses = new AnalysisModel(pool), cows = new CowModel(pool);
export async function get(req, res) { res.json(notFound(await analyses.get(idParam(req), analysisParam(req)))); }
export async function create(req, res) {
  const body = parse(object({ capture_source: z.enum(['camera', 'gallery']), client_request_id: uuid.optional() }), req.body);
  notFound(await cows.get(idParam(req), cowParam(req)));
  const analysis = await analyses.create(idParam(req), cowParam(req), req.userId,
    body.client_request_id || randomUUID(), body.capture_source);
  if (!analysis) throw new HttpError(409, 'client_request_id ya usado en otro análisis');
  res.status(201).json(analysis);
}
