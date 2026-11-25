import { Router } from 'express';
import { requireRanch } from '../middleware/auth.middleware.js';
import * as cow from '../controller/cow.controller.js';

export const router = Router();
router.get('/ranches/:ranchId/cows', requireRanch(), cow.list);
router.post('/ranches/:ranchId/cows', requireRanch(['owner', 'manager', 'worker']), cow.create);
router.get('/ranches/:ranchId/cows/:cowId', requireRanch(), cow.get);
router.get('/ranches/:ranchId/cows/:cowId/photo', requireRanch(), cow.photo);
router.patch('/ranches/:ranchId/cows/:cowId', requireRanch(['owner', 'manager', 'worker']), cow.update);
