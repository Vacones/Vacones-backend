import { randomInt } from 'node:crypto';
import { z } from 'zod';
import { pool } from '../db.js';
import { HttpError, parse, text } from '../http.js';
import { MembershipModel } from '../model/membership.model.js';
import { RanchModel } from '../model/ranch.model.js';
import { createRanchWithOwner } from '../service/ranch.service.js';
import { idParam, notFound, object } from './common.js';

const ranches = new RanchModel(pool);
const memberships = new MembershipModel(pool);
// Sin 0, O, 1 ni I para que el código se pueda dictar o copiar a mano sin confusiones.
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 8 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');

export async function list(req, res) { res.json(await ranches.listForUser(req.userId)); }
export async function create(req, res) {
  const body = parse(object({ name: text(120), timezone: text(80).default('America/Mexico_City') }), req.body);
  res.status(201).json({ ...(await createRanchWithOwner(req.userId, body.name, body.timezone)), role: 'owner' });
}
export async function update(req, res) {
  const body = parse(object({ name: text(120).optional(), timezone: text(80).optional() }), req.body);
  if (!Object.keys(body).length) throw new HttpError(400, 'No hay cambios');
  res.json(notFound(await ranches.update(idParam(req), body.name, body.timezone)));
}

async function storeNewCode(ranchId) {
  // El índice único evita repetir códigos; con 32^8 combinaciones un choque es muy raro.
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return (await ranches.setInviteCode(ranchId, newCode())).invite_code;
    } catch (error) {
      if (error.code !== '23505') throw error;
    }
  }
  throw new HttpError(503, 'No se pudo generar el código, intenta de nuevo');
}

export async function inviteCode(req, res) {
  const ranchId = idParam(req);
  const current = notFound(await ranches.inviteCode(ranchId)).invite_code;
  res.json({ invite_code: current ?? await storeNewCode(ranchId) });
}
export async function rotateInviteCode(req, res) {
  res.json({ invite_code: await storeNewCode(idParam(req)) });
}
export async function join(req, res) {
  const body = parse(object({ invite_code: z.string().trim().toUpperCase().regex(/^[A-Z2-9]{8}$/) }), req.body);
  const ranch = await ranches.findByInviteCode(body.invite_code);
  if (!ranch) throw new HttpError(404, 'Código no válido');
  const joined = await memberships.join(ranch.id, req.userId, 'worker');
  if (joined) return res.status(201).json({ ...ranch, role: joined.role });
  const existing = await memberships.get(ranch.id, req.userId);
  if (existing?.status !== 'active') throw new HttpError(403, 'Tu acceso a este rancho está desactivado');
  res.json({ ...ranch, role: existing.role });
}
