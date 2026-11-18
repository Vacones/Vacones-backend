import { one } from './query.js';

export class DashboardModel {
  constructor(db) { this.db = db; }
  get(ranchId) {
    return one(this.db, `SELECT
      (SELECT count(*)::int FROM cows WHERE ranch_id=$1 AND status='active') AS active_cows,
      (SELECT count(*)::int FROM corrals WHERE ranch_id=$1) AS corrals,
      (SELECT count(*)::int FROM analyses WHERE ranch_id=$1 AND status='completed') AS completed_analyses,
      (SELECT round(avg(bcs),2) FROM bcs_assessments WHERE ranch_id=$1) AS average_saved_bcs,
      (SELECT count(*)::int FROM bcs_assessments WHERE ranch_id=$1 AND bcs<=2.75) AS low_bcs_assessments`, [ranchId]);
  }
}
