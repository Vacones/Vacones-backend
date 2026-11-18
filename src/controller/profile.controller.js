import { z } from 'zod';
import { pool } from '../db.js';
import { HttpError, parse, text } from '../http.js';
import { UserModel } from '../model/user.model.js';
import { hashPassword, verifyPassword } from '../service/password.service.js';
import { notFound, object } from './common.js';

const users = new UserModel(pool);
export async function profile(req, res) { res.json(notFound(await users.profile(req.userId))); }
export async function updateProfile(req, res) {
  const body = parse(object({ full_name: text(120).optional(), email: z.email().max(254).optional() }), req.body);
  if (!Object.keys(body).length) throw new HttpError(400, 'No hay cambios');
  res.json(notFound(await users.updateProfile(req.userId, body.full_name, body.email)));
}
export async function changePassword(req, res) {
  const body = parse(object({ current_password: z.string(), new_password: z.string().min(12).max(128) }), req.body);
  const user = notFound(await users.findById(req.userId));
  if (!(await verifyPassword(user.password_hash, body.current_password))) throw new HttpError(401, 'Contraseña actual incorrecta');
  await users.updatePassword(req.userId, await hashPassword(body.new_password));
  res.json({ changed: true });
}
