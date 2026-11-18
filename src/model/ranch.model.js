import { one, rows } from './query.js';

export class RanchModel {
  constructor(db) { this.db = db; }
  listForUser(userId) {
    return rows(this.db, `SELECT r.id,r.name,r.timezone,r.created_at,m.role FROM ranches r
      JOIN ranches_membership m ON m.ranch_id=r.id
      WHERE m.user_id=$1 AND m.status='active' ORDER BY r.created_at DESC`, [userId]);
  }
  create(name, timezone) { return one(this.db, 'INSERT INTO ranches(name,timezone) VALUES ($1,$2) RETURNING *', [name, timezone]); }
  update(id, name, timezone) {
    return one(this.db, 'UPDATE ranches SET name=COALESCE($2,name),timezone=COALESCE($3,timezone) WHERE id=$1 RETURNING *', [id, name, timezone]);
  }
}
