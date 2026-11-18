import { Router } from 'express';
import * as profile from '../controller/profile.controller.js';

export const router = Router();
router.get('/me', profile.profile);
router.patch('/me', profile.updateProfile);
router.post('/me/password', profile.changePassword);
