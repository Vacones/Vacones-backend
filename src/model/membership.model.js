import { one, rows } from './query.js';

export class MembershipModel {
  constructor(db) { this.db = db; }
  get(ranchId, userId) {
    return one(this.db, 'SELECT ranch_id,user_id,role,status FROM ranches_membership WHERE ranch_id=$1 AND user_id=$2', [ranchId, userId]);
  }
  addOwner(ranchId, userId) {
    return one(this.db, "INSERT INTO ranches_membership(ranch_id,user_id,role) VALUES ($1,$2,'owner') RETURNING ranch_id,user_id,role,status", [ranchId, userId]);
  }
  list(ranchId) {
    return rows(this.db, `SELECT u.id,u.full_name,u.email,m.role,m.status,m.joined_at FROM ranches_membership m
      JOIN users u ON u.id=m.user_id WHERE m.ranch_id=$1 ORDER BY m.joined_at`, [ranchId]);
  }
  join(ranchId, userId, role) {
    return one(this.db, `INSERT INTO ranches_membership(ranch_id,user_id,role) VALUES ($1,$2,$3)
      ON CONFLICT (ranch_id,user_id) DO NOTHING RETURNING ranch_id,user_id,role,status`, [ranchId, userId, role]);
  }
  addByEmail(ranchId, email, role) {
    return one(this.db, `INSERT INTO ranches_membership(ranch_id,user_id,role)
      SELECT $1,id,$3 FROM users WHERE lower(email)=lower($2)
      RETURNING ranch_id,user_id,role,status,joined_at`, [ranchId, email, role]);
  }
}
