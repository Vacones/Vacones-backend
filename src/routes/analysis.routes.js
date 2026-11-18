import { Router } from 'express';
import { requireRanch } from '../middleware/auth.middleware.js';
import * as analysis from '../controller/analysis.controller.js';

export const router = Router();
const edit = requireRanch(['owner', 'manager', 'worker']);
router.post('/ranches/:ranchId/cows/:cowId/analyses', edit, analysis.create);
router.get('/ranches/:ranchId/analyses/:analysisId', requireRanch(), analysis.get);
