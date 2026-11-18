import { Router } from 'express';
import { requireRanch } from '../middleware/auth.middleware.js';
import * as lactation from '../controller/lactation.controller.js';

export const router = Router();
router.get('/ranches/:ranchId/cows/:cowId/lactations', requireRanch(), lactation.list);
router.post('/ranches/:ranchId/cows/:cowId/lactations', requireRanch(['owner', 'manager', 'worker']), lactation.create);
router.patch('/ranches/:ranchId/cows/:cowId/lactations/:lactationId/end', requireRanch(['owner', 'manager', 'worker']), lactation.end);
