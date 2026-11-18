import { z } from 'zod';
import { pool } from '../db.js';
import { HttpError, parse, text } from '../http.js';
import { UserModel } from '../model/user.model.js';
import { hashPassword, verifyPassword } from '../service/password.service.js';
import { issueToken } from '../service/token.service.js';
import { object } from './common.js';

const users = new UserModel(pool);
const registerBody = object({ full_name: text(120), email: z.email().max(254), password: z.string().min(12).max(128) });

export async function register(req, res) {
  const body = parse(registerBody, req.body);
  const user = await users.create(body.full_name, body.email, await hashPassword(body.password));
  res.status(201).json({ user, token: issueToken(user.id) });
}

export async function login(req, res) {
  const body = parse(object({ email: z.email(), password: z.string() }), req.body);
  const user = await users.findByEmail(body.email);
  if (!user || !(await verifyPassword(user.password_hash, body.password))) throw new HttpError(401, 'Credenciales incorrectas');
  res.json({ user: { id: user.id, full_name: user.full_name, email: user.email }, token: issueToken(user.id) });
}
