import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { pool } from '../db.js';
import { HttpError, optionalText, parse, uuid } from '../http.js';
import { AnalysisModel } from '../model/analysis.model.js';
import { CowModel } from '../model/cow.model.js';
import { confirmAssessment } from '../service/assessment.service.js';
import { savePhotos } from '../service/photo.service.js';
import { requestPrediction } from '../service/inference.service.js';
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
export async function uploadPhotos(req, res) {
  const ranchId = idParam(req), id = analysisParam(req);
  const analysis = notFound(await analyses.get(ranchId, id));
  if (analysis.status !== 'created') throw new HttpError(409, 'Este análisis ya recibió fotos');
  const keys = await savePhotos(id, req.files);
  const updated = await analyses.markUploaded(ranchId, id, keys);
  if (!updated) throw new HttpError(409, 'El análisis cambió de estado');
  res.json({ analysis_id: id, status: updated.status, photo_keys: keys });
}
export async function predict(req, res) {
  const ranchId = idParam(req), id = analysisParam(req);
  const analysis = notFound(await analyses.markProcessing(ranchId, id));
  try {
    const result = await requestPrediction(id, analysis.image_s3_keys);
    const updated = await analyses.complete(ranchId, id, result);
    res.json({ analysis: updated, prediction: result });
  } catch (error) {
    console.error('Fallo del servicio BCS:', error);
    await analyses.fail(ranchId, id);
    throw new HttpError(502, 'No se pudo completar la predicción');
  }
}
export async function confirm(req, res) {
  const body = parse(object({ notes: optionalText(2000) }), req.body);
  const ranchId = idParam(req), analysisId = analysisParam(req);
  const analysis = notFound(await analyses.get(ranchId, analysisId));
  res.status(201).json(await confirmAssessment(ranchId, analysis.cow_id, analysisId, req.userId, body.notes));
}
