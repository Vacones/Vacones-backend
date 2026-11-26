import { one, rows } from './query.js';

export class InvitationModel {
  constructor(db) { this.db = db; }

  create(ranchId, userId, invitedBy, role) {
    return one(this.db, `INSERT INTO ranch_invitations(ranch_id,invited_user_id,invited_by,role)
      VALUES ($1,$2,$3,$4) RETURNING id,ranch_id,invited_user_id,role,status,created_at`,
    [ranchId, userId, invitedBy, role]);
  }

  inbox(userId) {
    return rows(this.db, `SELECT i.id,i.ranch_id,r.name AS ranch_name,i.role,i.status,i.created_at,
      u.full_name AS invited_by_name
      FROM ranch_invitations i JOIN ranches r ON r.id=i.ranch_id
      JOIN users u ON u.id=i.invited_by
      WHERE i.invited_user_id=$1 AND i.status='pending'
      ORDER BY i.created_at DESC`, [userId]);
  }

  forRanch(ranchId) {
    return rows(this.db, `SELECT i.id,i.invited_user_id,u.full_name,u.email,i.role,i.status,i.created_at,i.responded_at
      FROM ranch_invitations i JOIN users u ON u.id=i.invited_user_id
      WHERE i.ranch_id=$1 AND i.status='pending' ORDER BY i.created_at DESC`, [ranchId]);
  }

  pendingForUser(id, userId) {
    return one(this.db, `SELECT id,ranch_id,invited_user_id,role FROM ranch_invitations
      WHERE id=$1 AND invited_user_id=$2 AND status='pending' FOR UPDATE`, [id, userId]);
  }

  respond(id, status) {
    return one(this.db, `UPDATE ranch_invitations SET status=$2,responded_at=now()
      WHERE id=$1 AND status='pending' RETURNING id,ranch_id,role,status,responded_at`, [id, status]);
  }
}
