export class HealthModel {
  constructor(db) { this.db = db; }
  async check() { await this.db.query('SELECT 1'); }
}
