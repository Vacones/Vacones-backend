import { one, rows } from './query.js';

export class LactationModel {
  constructor(db) { this.db = db; }
  list(ranchId, cowId) {
    return rows(this.db, 'SELECT * FROM lactations WHERE ranch_id=$1 AND cow_id=$2 ORDER BY calving_date DESC', [ranchId, cowId]);
  }
  create(ranchId, cowId, calvingDate) {
    return one(this.db, 'INSERT INTO lactations(ranch_id,cow_id,calving_date) VALUES ($1,$2,$3) RETURNING *', [ranchId, cowId, calvingDate]);
  }
  end(ranchId, cowId, lactationId, endedOn) {
    return one(this.db, `UPDATE lactations SET ended_on=$4 WHERE ranch_id=$1 AND cow_id=$2 AND id=$3
      AND ended_on IS NULL RETURNING *`, [ranchId, cowId, lactationId, endedOn]);
  }
}
