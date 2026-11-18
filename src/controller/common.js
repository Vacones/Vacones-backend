import { z } from 'zod';
import { HttpError, parse, text, uuid } from '../http.js';

export const object = shape => z.strictObject(shape);
export const idParam = req => parse(uuid, req.params.ranchId);
export const cowParam = req => parse(uuid, req.params.cowId);
export const analysisParam = req => parse(uuid, req.params.analysisId);
export const nullableText = (max = 200) => text(max).nullable().optional();
export const date = z.iso.date();
export function notFound(value) {
  if (!value) throw new HttpError(404, 'Registro no encontrado');
  return value;
}
