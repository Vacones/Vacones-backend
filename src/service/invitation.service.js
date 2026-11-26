import { transaction } from '../db.js';
import { HttpError } from '../http.js';
import { InvitationModel } from '../model/invitation.model.js';
import { MembershipModel } from '../model/membership.model.js';
import { UserModel } from '../model/user.model.js';

export async function createInvitation(ranchId, invitedBy, email, role) {
  return transaction(async client => {
    const users = new UserModel(client);
    const memberships = new MembershipModel(client);
    const invitee = await users.findByEmail(email);
    if (!invitee) throw new HttpError(404, 'El usuario debe registrarse antes de recibir una invitación');
    if (await memberships.get(ranchId, invitee.id)) {
      throw new HttpError(409, 'Este usuario ya pertenece al rancho');
    }
    return new InvitationModel(client).create(ranchId, invitee.id, invitedBy, role);
  });
}

export async function respondToInvitation(id, userId, decision) {
  return transaction(async client => {
    const invitations = new InvitationModel(client);
    const invitation = await invitations.pendingForUser(id, userId);
    if (!invitation) throw new HttpError(404, 'Invitación pendiente no encontrada');
    if (decision === 'accepted') {
      const member = await new MembershipModel(client).join(invitation.ranch_id, userId, invitation.role);
      if (!member) throw new HttpError(409, 'Ya perteneces a este rancho');
    }
    return invitations.respond(id, decision);
  });
}
