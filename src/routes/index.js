import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { router as auth } from './auth.routes.js';
import { router as profile } from './profile.routes.js';
import { router as ranch } from './ranch.routes.js';
import { router as membership } from './membership.routes.js';
import { router as invitation } from './invitation.routes.js';
import { router as corral } from './corral.routes.js';
import { router as cow } from './cow.routes.js';
import { router as lactation } from './lactation.routes.js';
import { router as analysis } from './analysis.routes.js';
import { router as history } from './history.routes.js';
import { router as dashboard } from './dashboard.routes.js';

export const router = Router();
router.use(auth);
router.use(requireAuth);
for (const moduleRouter of [profile, ranch, membership, invitation, corral, cow, lactation, analysis, history, dashboard]) router.use(moduleRouter);
