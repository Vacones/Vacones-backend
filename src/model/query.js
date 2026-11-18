export const one = async (db, sql, params = []) => (await db.query(sql, params)).rows[0] || null;
export const rows = async (db, sql, params = []) => (await db.query(sql, params)).rows;
