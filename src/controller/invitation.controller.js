import { z } from 'zod';
import { pool } from '../db.js';
import { HttpError, parse, uuid } from '../http.js';
import { InvitationModel } from '../model/invitation.model.js';
import { createInvitation, respondToInvitation } from '../service/invitation.service.js';
import { idParam, object } from './common.js';

const invitations = new InvitationModel(pool);

export async function create(req, res) {
  const ranchId = idParam(req);
  const body = parse(object({ email: z.email().max(254), role: z.enum(['manager', 'worker', 'viewer']) }), req.body);
  if (req.membership.role === 'manager' && body.role === 'manager') {
    throw new HttpError(403, 'Solo el propietario puede invitar encargados');
  }
  res.status(201).json(await createInvitation(ranchId, req.userId, body.email, body.role));
}

export async function inbox(req, res) { res.json(await invitations.inbox(req.userId)); }
export async function forRanch(req, res) { res.json(await invitations.forRanch(idParam(req))); }

export async function accept(req, res) {
  const id = parse(uuid, req.params.invitationId);
  res.json(await respondToInvitation(id, req.userId, 'accepted'));
}

export async function decline(req, res) {
  const id = parse(uuid, req.params.invitationId);
  res.json(await respondToInvitation(id, req.userId, 'declined'));
}
