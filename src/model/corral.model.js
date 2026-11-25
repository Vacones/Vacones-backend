import { one, rows } from './query.js';

export class CorralModel {
  constructor(db) { this.db = db; }
  list(ranchId) { return rows(this.db, 'SELECT * FROM corrals WHERE ranch_id=$1 ORDER BY name', [ranchId]); }
  create(ranchId, name) { return one(this.db, 'INSERT INTO corrals(ranch_id,name) VALUES ($1,$2) RETURNING *', [ranchId, name]); }
  update(ranchId, corralId, name) { return one(this.db, 'UPDATE corrals SET name=$3 WHERE ranch_id=$1 AND id=$2 RETURNING *', [ranchId, corralId, name]); }
}
