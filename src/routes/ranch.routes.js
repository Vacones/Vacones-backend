import { Router } from 'express';
import { requireRanch } from '../middleware/auth.middleware.js';
import { joinLimit } from '../middleware/limits.middleware.js';
import * as ranch from '../controller/ranch.controller.js';

export const router = Router();
router.get('/ranches', ranch.list);
router.post('/ranches', ranch.create);
router.post('/ranches/join', joinLimit, ranch.join);
router.patch('/ranches/:ranchId', requireRanch(['owner']), ranch.update);
router.get('/ranches/:ranchId/invite-code', requireRanch(['owner', 'manager']), ranch.inviteCode);
router.post('/ranches/:ranchId/invite-code', requireRanch(['owner']), ranch.rotateInviteCode);
