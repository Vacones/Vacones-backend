import multer from 'multer';
import { rateLimit } from 'express-rate-limit';

export const photos = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024, files: 3 } });
export const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false });
// Se cuenta por usuario y no por IP: limita que una cuenta pruebe códigos al azar.
export const joinLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false,
  keyGenerator: req => req.userId });
