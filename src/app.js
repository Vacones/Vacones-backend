import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { config } from './config.js';
import { pool } from './db.js';
import { router } from './routes/index.js';
import { errorHandler } from './middleware/error.middleware.js';
import { HealthModel } from './model/health.model.js';

export const app = express();
app.disable('x-powered-by');
// Railway pone un proxy delante; sin esto todos los usuarios comparten el mismo límite de intentos.
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: '100kb' }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: 'draft-8', legacyHeaders: false }));
app.get('/health', async (_req, res) => {
  await new HealthModel(pool).check();
  res.json({ status: 'ok', database: 'ok' });
});
app.use('/api', router);
app.use((_req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));
app.use(errorHandler);
