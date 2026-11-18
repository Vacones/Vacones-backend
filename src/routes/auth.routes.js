import { Router } from 'express';
import { authLimit } from '../middleware/limits.middleware.js';
import * as auth from '../controller/auth.controller.js';

export const router = Router();
router.post('/auth/register', authLimit, auth.register);
router.post('/auth/login', authLimit, auth.login);
