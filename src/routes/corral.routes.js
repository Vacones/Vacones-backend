import { Router } from 'express';
import { requireRanch } from '../middleware/auth.middleware.js';
import * as corral from '../controller/corral.controller.js';

export const router = Router();
router.get('/ranches/:ranchId/corrals', requireRanch(), corral.list);
router.post('/ranches/:ranchId/corrals', requireRanch(['owner', 'manager', 'worker']), corral.create);
router.patch('/ranches/:ranchId/corrals/:corralId', requireRanch(['owner', 'manager', 'worker']), corral.update);
