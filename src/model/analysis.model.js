import { one, rows } from './query.js';

export class AnalysisModel {
  constructor(db) { this.db = db; }
  async create(ranchId, cowId, userId, clientRequestId, captureSource) {
    const params = [ranchId, cowId, userId, clientRequestId, captureSource];
    const inserted = await one(this.db, `INSERT INTO analyses(ranch_id,cow_id,requested_by,client_request_id,capture_source)
      VALUES ($1,$2,$3,$4,$5) ON CONFLICT (ranch_id,client_request_id) DO NOTHING RETURNING *`, params);
    if (inserted) return inserted;
    const existing = await one(this.db, 'SELECT * FROM analyses WHERE ranch_id=$1 AND client_request_id=$2', [ranchId, clientRequestId]);
    return existing && existing.cow_id === cowId && existing.requested_by === userId && existing.capture_source === captureSource
      ? existing : null;
  }
  get(ranchId, analysisId) { return one(this.db, 'SELECT * FROM analyses WHERE ranch_id=$1 AND id=$2', [ranchId, analysisId]); }
  listForCow(ranchId, cowId) {
    return rows(this.db, 'SELECT * FROM analyses WHERE ranch_id=$1 AND cow_id=$2 ORDER BY created_at DESC LIMIT 100', [ranchId, cowId]);
  }
}
