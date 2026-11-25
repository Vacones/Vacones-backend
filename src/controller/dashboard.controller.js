import { pool } from '../db.js';
import { DashboardModel } from '../model/dashboard.model.js';
import { idParam } from './common.js';

const dashboard = new DashboardModel(pool);
export async function get(req, res) { res.json(await dashboard.get(idParam(req))); }
