import { one, rows } from './query.js';

export class CowModel {
  constructor(db) { this.db = db; }
  list(ranchId, status) {
    return rows(this.db, `SELECT c.id,c.name,c.ear_tag,c.breed,c.status,c.notes,c.created_at,c.corral_id,
      co.name AS corral_name FROM cows c LEFT JOIN corrals co ON co.id=c.corral_id
      WHERE c.ranch_id=$1 AND ($2::text IS NULL OR c.status=$2) ORDER BY c.created_at DESC LIMIT 500`,
      [ranchId, status || null]);
  }
  get(ranchId, cowId) { return one(this.db, 'SELECT * FROM cows WHERE ranch_id=$1 AND id=$2', [ranchId, cowId]); }
  create(ranchId, data) {
    return one(this.db, `INSERT INTO cows(ranch_id,name,ear_tag,breed,corral_id,notes)
      VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [ranchId, data.name ?? null, data.ear_tag, data.breed ?? null, data.corral_id ?? null, data.notes ?? null]);
  }
  update(ranchId, cowId, data) {
    const allowed = ['name', 'ear_tag', 'breed', 'corral_id', 'notes', 'status'];
    const fields = allowed.filter(field => Object.hasOwn(data, field));
    const assignments = fields.map((field, index) => `${field}=$${index + 3}`).join(',');
    return one(this.db, `UPDATE cows SET ${assignments} WHERE ranch_id=$1 AND id=$2 RETURNING *`,
      [ranchId, cowId, ...fields.map(field => data[field])]);
  }
}
