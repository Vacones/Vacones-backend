import { Router } from 'express';
import { requireRanch } from '../middleware/auth.middleware.js';
import * as history from '../controller/history.controller.js';

export const router = Router();
router.get('/ranches/:ranchId/cows/:cowId/analyses', requireRanch(), history.listAnalyses);
router.get('/ranches/:ranchId/cows/:cowId/assessments', requireRanch(), history.listAssessments);
