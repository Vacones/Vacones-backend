import { HttpError } from '../http.js';
import { pool } from '../db.js';
import { MembershipModel } from '../model/membership.model.js';
import { verifyToken } from '../service/token.service.js';

export function requireAuth(req, _res, next) {
  const match = /^Bearer (.+)$/i.exec(req.get('authorization') || '');
  if (!match) return next(new HttpError(401, 'Falta token Bearer'));
  try {
    req.userId = verifyToken(match[1]);
    next();
  } catch {
    next(new HttpError(401, 'Token inválido o vencido'));
  }
}

export function requireRanch(roles = []) {
  return async (req, _res, next) => {
    try {
      const membership = await new MembershipModel(pool).get(req.params.ranchId, req.userId);
      if (!membership || membership.status !== 'active') throw new HttpError(404, 'Rancho no encontrado');
      if (roles.length && !roles.includes(membership.role)) throw new HttpError(403, 'Sin permiso');
      req.membership = membership;
      next();
    } catch (error) { next(error); }
  };
}
