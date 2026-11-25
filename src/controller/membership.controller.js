import { z } from 'zod';
import { pool } from '../db.js';
import { HttpError, parse } from '../http.js';
import { MembershipModel } from '../model/membership.model.js';
import { idParam, object } from './common.js';

const memberships = new MembershipModel(pool);
export async function list(req, res) { res.json(await memberships.list(idParam(req))); }
export async function add(req, res) {
  const body = parse(object({ email: z.email(), role: z.enum(['manager', 'worker', 'viewer']) }), req.body);
  const member = await memberships.addByEmail(idParam(req), body.email, body.role);
  if (!member) throw new HttpError(404, 'Usuario no registrado');
  res.status(201).json(member);
}
