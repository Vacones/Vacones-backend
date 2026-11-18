import { one, rows } from './query.js';

export class AssessmentModel {
  constructor(db) { this.db = db; }
  insert(ranchId, cowId, analysisId, userId, bcs, notes) {
    return one(this.db, `INSERT INTO bcs_assessments(ranch_id,cow_id,analysis_id,reviewed_by,bcs,notes)
      VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (analysis_id) DO NOTHING RETURNING *`,
      [ranchId, cowId, analysisId, userId, bcs, notes ?? null]);
  }
  getByAnalysis(analysisId) { return one(this.db, 'SELECT * FROM bcs_assessments WHERE analysis_id=$1', [analysisId]); }
  listForCow(ranchId, cowId) {
    return rows(this.db, 'SELECT * FROM bcs_assessments WHERE ranch_id=$1 AND cow_id=$2 ORDER BY assessed_at DESC LIMIT 100', [ranchId, cowId]);
  }
}
