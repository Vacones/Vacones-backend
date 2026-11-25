import { one, rows } from './query.js';

export class RanchModel {
  constructor(db) { this.db = db; }
  listForUser(userId) {
    return rows(this.db, `SELECT r.id,r.name,r.timezone,r.created_at,m.role FROM ranches r
      JOIN ranches_membership m ON m.ranch_id=r.id
      WHERE m.user_id=$1 AND m.status='active' ORDER BY r.created_at DESC`, [userId]);
  }
  create(name, timezone) { return one(this.db, 'INSERT INTO ranches(name,timezone) VALUES ($1,$2) RETURNING id,name,timezone,created_at', [name, timezone]); }
  inviteCode(id) { return one(this.db, 'SELECT invite_code FROM ranches WHERE id=$1', [id]); }
  setInviteCode(id, code) {
    return one(this.db, 'UPDATE ranches SET invite_code=$2 WHERE id=$1 RETURNING invite_code', [id, code]);
  }
  findByInviteCode(code) {
    return one(this.db, 'SELECT id,name,timezone,created_at FROM ranches WHERE invite_code=$1', [code]);
  }
  update(id, name, timezone) {
    return one(this.db, `UPDATE ranches SET name=COALESCE($2,name),timezone=COALESCE($3,timezone) WHERE id=$1
      RETURNING id,name,timezone,created_at`, [id, name, timezone]);
  }
}
