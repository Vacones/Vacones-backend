import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { router as auth } from './auth.routes.js';
import { router as profile } from './profile.routes.js';

export const router = Router();
router.use(auth);
router.use(requireAuth);
for (const moduleRouter of [profile]) router.use(moduleRouter);
