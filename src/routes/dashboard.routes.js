import { Router } from 'express';
import { requireRanch } from '../middleware/auth.middleware.js';
import * as dashboard from '../controller/dashboard.controller.js';

export const router = Router();
router.get('/ranches/:ranchId/dashboard', requireRanch(), dashboard.get);
