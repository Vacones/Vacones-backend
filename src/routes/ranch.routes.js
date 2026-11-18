import { Router } from 'express';
import { requireRanch } from '../middleware/auth.middleware.js';
import * as ranch from '../controller/ranch.controller.js';

export const router = Router();
router.get('/ranches', ranch.list);
router.post('/ranches', ranch.create);
router.patch('/ranches/:ranchId', requireRanch(['owner']), ranch.update);
