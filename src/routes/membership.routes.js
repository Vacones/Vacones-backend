import { Router } from 'express';
import { requireRanch } from '../middleware/auth.middleware.js';
import * as membership from '../controller/membership.controller.js';

export const router = Router();
router.get('/ranches/:ranchId/members', requireRanch(), membership.list);
router.post('/ranches/:ranchId/members', requireRanch(['owner']), membership.add);
