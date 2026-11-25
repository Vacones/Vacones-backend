import { one, rows } from './query.js';

// Los ranchos antiguos pueden tener una zona horaria de texto desconocida.
// En ese caso la fecha local y los indicadores que dependen de ella quedan vacíos.
const ranchClock = `SELECT (CURRENT_TIMESTAMP AT TIME ZONE tz.name)::date AS today
  FROM ranches r LEFT JOIN pg_timezone_names tz ON tz.name = r.timezone WHERE r.id = $1`;

function details(source) {
  return `SELECT c.id, c.ranch_id, c.ear_tag, c.name, c.breed, c.status, c.notes, c.created_at, c.corral_id,
    c.birth_date::text AS birth_date, c.weight_kg, c.weight_measured_on::text AS weight_measured_on,
    co.name AS corral_name,
    CASE WHEN c.birth_date <= clock.today THEN
      (EXTRACT(YEAR FROM age(clock.today, c.birth_date)) * 12 +
       EXTRACT(MONTH FROM age(clock.today, c.birth_date)))::int END AS age_months,
    CASE WHEN l.calving_date <= clock.today THEN clock.today - l.calving_date END AS days_in_milk
    FROM ${source} c CROSS JOIN (${ranchClock}) clock
    LEFT JOIN corrals co ON co.id = c.corral_id
    LEFT JOIN lactations l ON l.ranch_id = c.ranch_id AND l.cow_id = c.id AND l.ended_on IS NULL`;
}

export class CowModel {
  constructor(db) { this.db = db; }

  async localDate(ranchId) {
    return (await one(this.db, `SELECT today::text FROM (${ranchClock}) clock`, [ranchId]))?.today;
  }

  list(ranchId, status) {
    return rows(this.db, `${details('cows')}
      WHERE c.ranch_id=$1 AND ($2::text IS NULL OR c.status=$2)
      ORDER BY c.created_at DESC LIMIT 500`, [ranchId, status || null]);
  }

  get(ranchId, cowId) {
    return one(this.db, `${details('cows')} WHERE c.ranch_id=$1 AND c.id=$2`, [ranchId, cowId]);
  }

  create(ranchId, data) {
    return one(this.db, `WITH saved AS (
      INSERT INTO cows(ranch_id,name,ear_tag,breed,corral_id,notes,birth_date,weight_kg,weight_measured_on)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *
    ) ${details('saved')}`, [ranchId, data.name, data.ear_tag, data.breed, data.corral_id,
      data.notes, data.birth_date, data.weight_kg, data.weight_measured_on]);
  }

  update(ranchId, cowId, data) {
    const allowed = ['name', 'ear_tag', 'breed', 'corral_id', 'notes', 'status',
      'birth_date', 'weight_kg', 'weight_measured_on'];
    const fields = allowed.filter(field => Object.hasOwn(data, field));
    const assignments = fields.map((field, index) => `${field}=$${index + 3}`);
    if (Object.hasOwn(data, 'weight_kg') && !Object.hasOwn(data, 'weight_measured_on')) {
      assignments.push('weight_measured_on=NULL');
    }
    return one(this.db, `WITH saved AS (
      UPDATE cows SET ${assignments.join(',')} WHERE ranch_id=$1 AND id=$2 RETURNING *
    ) ${details('saved')}`, [ranchId, cowId, ...fields.map(field => data[field])]);
  }
}
