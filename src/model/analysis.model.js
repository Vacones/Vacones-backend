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
  latestPhotoForCow(ranchId, cowId) {
    return one(this.db, `SELECT id, image_s3_key FROM analyses
      WHERE ranch_id=$1 AND cow_id=$2 AND image_s3_key IS NOT NULL
      ORDER BY created_at DESC, id DESC LIMIT 1`, [ranchId, cowId]);
  }
  markUploaded(ranchId, id, keys) {
    return one(this.db, `UPDATE analyses SET image_s3_key=$3,image_s3_keys=$4::jsonb,status='uploaded'
      WHERE ranch_id=$1 AND id=$2 AND status='created' RETURNING *`, [ranchId, id, keys[0], JSON.stringify(keys)]);
  }
  markProcessing(ranchId, id) {
    return one(this.db, "UPDATE analyses SET status='processing' WHERE ranch_id=$1 AND id=$2 AND status='uploaded' RETURNING *", [ranchId, id]);
  }
  complete(ranchId, id, result) {
    return one(this.db, `UPDATE analyses SET status=$3,predicted_bcs=$4,model_version=$5,
      abstention_reason=$6,error_code=NULL,completed_at=now()
      WHERE ranch_id=$1 AND id=$2 AND status='processing' RETURNING *`,
      [ranchId, id, result.bcs == null ? 'not_evaluable' : 'completed', result.bcs ?? null,
        'dinov2-ridge-2026-11-12', result.bcs == null ? 'Ninguna foto válida' : null]);
  }
  fail(ranchId, id) {
    return one(this.db, `UPDATE analyses SET status='failed',error_code='INFERENCE_ERROR',completed_at=now()
      WHERE ranch_id=$1 AND id=$2 AND status='processing' RETURNING id`, [ranchId, id]);
  }
  completedForUpdate(ranchId, cowId, analysisId) {
    return one(this.db, `SELECT id,predicted_bcs FROM analyses WHERE ranch_id=$1 AND cow_id=$2 AND id=$3
      AND status='completed' FOR UPDATE`, [ranchId, cowId, analysisId]);
  }
}
