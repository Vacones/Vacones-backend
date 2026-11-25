import { Router } from 'express';
import { requireRanch } from '../middleware/auth.middleware.js';
import { photos } from '../middleware/limits.middleware.js';
import * as analysis from '../controller/analysis.controller.js';

export const router = Router();
const edit = requireRanch(['owner', 'manager', 'worker']);
router.post('/ranches/:ranchId/cows/:cowId/analyses', edit, analysis.create);
router.get('/ranches/:ranchId/analyses/:analysisId', requireRanch(), analysis.get);
router.post('/ranches/:ranchId/analyses/:analysisId/photos', edit, photos.array('photos', 3), analysis.uploadPhotos);
router.post('/ranches/:ranchId/analyses/:analysisId/predict', edit, analysis.predict);
router.post('/ranches/:ranchId/analyses/:analysisId/confirm', edit, analysis.confirm);
