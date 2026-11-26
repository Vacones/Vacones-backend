import { Router } from 'express';
import { requireRanch } from '../middleware/auth.middleware.js';
import * as invitation from '../controller/invitation.controller.js';

export const router = Router();
router.get('/me/invitations', invitation.inbox);
router.post('/me/invitations/:invitationId/accept', invitation.accept);
router.post('/me/invitations/:invitationId/decline', invitation.decline);
router.get('/ranches/:ranchId/invitations', requireRanch(['owner', 'manager']), invitation.forRanch);
router.post('/ranches/:ranchId/invitations', requireRanch(['owner', 'manager']), invitation.create);
